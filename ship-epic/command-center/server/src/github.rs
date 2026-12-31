//! PR and merge state, read through `gh`. GitHub is the only source that knows a PR merged:
//! a worker that finished before the merge, or never ran here, cannot report it.

use std::sync::LazyLock;

use regex_lite::{Regex, RegexBuilder};
use serde::Deserialize;

use crate::desktop::process::output_of;
use crate::state::{Checks, Ci, Outcome, PrState, PullRequest, ReviewBot, ReviewItem, Severity, State};
use crate::store::Store;

const PR_QUERY: &str = "query($owner: String!, $name: String!, $n: Int!) {
  repository(owner: $owner, name: $name) { pullRequest(number: $n) {
    mergeable headRefOid
    commits(last: 1) { nodes { commit { statusCheckRollup { contexts(first: 60) { nodes {
      __typename
      ... on CheckRun { name status conclusion }
      ... on StatusContext { context state description }
    } } } } } }
    reviews(first: 60) { nodes { author { login } } }
    comments(last: 40) { nodes { author { login } body } }
    reviewThreads(first: 100) { nodes { id isResolved path line comments(first: 1) { nodes { author { login } body url } } } }
  } }
}";

const FAILED_CONCLUSIONS: [&str; 6] = ["FAILURE", "TIMED_OUT", "CANCELLED", "ACTION_REQUIRED", "STARTUP_FAILURE", "ERROR"];

#[derive(Debug, Default, Deserialize)]
struct Nodes<T> {
    nodes: Vec<T>,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "__typename")]
enum Check {
    CheckRun { name: String, status: String, conclusion: Option<String> },
    StatusContext { context: String, state: String, description: Option<String> },
}

impl Check {
    fn name(&self) -> &str {
        match self {
            Self::CheckRun { name, .. } => name,
            Self::StatusContext { context, .. } => context,
        }
    }

    fn failed(&self) -> bool {
        let result = match self {
            Self::CheckRun { conclusion, .. } => conclusion.as_deref().unwrap_or_default(),
            Self::StatusContext { state, .. } => state,
        };
        FAILED_CONCLUSIONS.contains(&result)
    }

    fn is_running(&self) -> bool {
        match self {
            Self::CheckRun { status, .. } => status != "COMPLETED",
            Self::StatusContext { state, .. } => matches!(state.as_str(), "PENDING" | "EXPECTED"),
        }
    }

    /// What a status says about itself. A check run says nothing here.
    fn description(&self) -> &str {
        match self {
            Self::CheckRun { .. } => "",
            Self::StatusContext { description, .. } => description.as_deref().unwrap_or_default(),
        }
    }
}

#[derive(Debug, Deserialize)]
struct Author {
    login: String,
}

/// A review or a comment: who wrote it, and what they wrote.
#[derive(Debug, Default, Deserialize)]
#[serde(default)]
struct Post {
    /// None when the account is gone.
    author: Option<Author>,
    body: String,
    url: String,
}

impl Post {
    fn login(&self) -> &str {
        self.author.as_ref().map_or("", |author| &author.login)
    }
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Thread {
    is_resolved: bool,
    path: Option<String>,
    line: Option<u64>,
    comments: Nodes<Post>,
}

#[derive(Debug, Deserialize)]
struct Commit {
    commit: CommitChecks,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct CommitChecks {
    status_check_rollup: Option<Rollup>,
}

#[derive(Debug, Deserialize)]
struct Rollup {
    contexts: Nodes<Check>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Queried {
    mergeable: String,
    head_ref_oid: String,
    commits: Nodes<Commit>,
    reviews: Nodes<Post>,
    comments: Nodes<Post>,
    review_threads: Nodes<Thread>,
}

fn is_review_bot(name: &str) -> bool {
    name.to_lowercase().contains("coderabbit")
}

fn parse_checks(printed: &str) -> Option<Checks> {
    let reply: serde_json::Value = serde_json::from_str(printed).ok()?;
    let pr = Queried::deserialize(&reply["data"]["repository"]["pullRequest"]).ok()?;
    Some(checks_of(pr))
}

fn checks_of(pr: Queried) -> Checks {
    let rollup = pr.commits.nodes.into_iter().next().and_then(|commit| commit.commit.status_check_rollup);
    let all = rollup.map_or_default(|rollup| rollup.contexts.nodes);
    // The review bot posts its own check, which reads green even when it reviewed nothing.
    let (bots, ci): (Vec<_>, Vec<_>) = all.into_iter().partition(|check| is_review_bot(check.name()));
    let failing: Vec<_> = ci.iter().filter(|check| check.failed()).map(|check| check.name().to_owned()).collect();
    let running = ci.iter().any(Check::is_running);

    Checks {
        ci: match (ci.is_empty(), failing.is_empty(), running) {
            (true, ..) => Ci::None,
            (_, false, _) => Ci::Failing,
            (_, _, true) => Ci::Running,
            _ => Ci::Green,
        },
        failing,
        bot: review_bot(&pr.reviews.nodes, &pr.comments.nodes, bots.first(), !running),
        threads: pr.review_threads.nodes.iter().filter(|thread| !thread.is_resolved).count(),
        items: pr.review_threads.nodes.iter().enumerate().map(|(index, thread)| review_item(index, thread)).collect(),
        // GitHub answers UNKNOWN while it recomputes after the base moves; None lets the caller keep its last answer.
        conflict: match pr.mergeable.as_str() {
            "UNKNOWN" => None,
            word => Some(word == "CONFLICTING"),
        },
        head: pr.head_ref_oid.chars().take(8).collect(),
    }
}

/// The bot's own check says what it did; a clean review leaves no review object, only "Review completed".
/// No bot check once CI has finished means the repo runs no review bot.
fn review_bot(reviews: &[Post], comments: &[Post], check: Option<&Check>, ci_done: bool) -> ReviewBot {
    let said = check.map_or_default(Check::description).to_lowercase();
    if reviews.iter().any(|review| is_review_bot(review.login())) || said.contains("completed") {
        return ReviewBot::Reviewed;
    }
    if said.contains("rate limit") {
        return ReviewBot::Limited;
    }
    if said.contains("skipped") {
        return ReviewBot::Skipped;
    }
    if !said.is_empty() {
        return ReviewBot::Waiting;
    }
    let limited = |post: &Post| is_review_bot(post.login()) && post.body.to_lowercase().contains("rate limited by coderabbit");
    if comments.iter().any(limited) {
        ReviewBot::Limited
    } else if ci_done {
        ReviewBot::None
    } else {
        ReviewBot::Waiting
    }
}

static BOLD_TITLE: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\*\*([^*\n]{4,200})\*\*").expect("a valid pattern"));
static MARKUP: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"<[^>]*>|[_*`>#]").expect("a valid pattern"));

/// A bot's comment opens with a severity tag and a bold title.
fn review_item(index: usize, thread: &Thread) -> ReviewItem {
    let nothing = Post::default();
    let comment = thread.comments.nodes.first().unwrap_or(&nothing);
    let opening = comment.body.chars().take(200).collect::<String>().to_lowercase();
    let tagged = |tags: &[&str]| tags.iter().any(|tag| opening.contains(tag));

    let title = BOLD_TITLE.captures(&comment.body).map(|found| found[1].to_owned());
    let first_line = || {
        let plain = MARKUP.replace_all(&comment.body, "");
        plain.lines().map(str::trim).find(|line| !line.is_empty()).unwrap_or_default().to_owned()
    };
    let line = thread.line.map_or_default(|line| format!(":{line}"));

    ReviewItem {
        id: format!("T{}", index + 1),
        by: "PR review".to_owned(),
        author: comment.login().to_owned(),
        url: comment.url.clone(),
        severity: if tagged(&["critical", "potential issue", "major"]) {
            Severity::Major
        } else if tagged(&["refactor", "nitpick", "minor", "trivial"]) {
            Severity::Minor
        } else {
            Severity::Note
        },
        claim: title.unwrap_or_else(first_line).chars().take(300).collect(),
        anchor: thread.path.as_ref().map_or_default(|path| format!("{path}{line}")),
        outcome: if thread.is_resolved { Outcome::Fixed } else { Outcome::Open },
    }
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Listed {
    number: u64,
    title: String,
    url: String,
    state: PrState,
    is_draft: bool,
    merged_at: Option<String>,
    head_ref_name: String,
}

impl From<Listed> for PullRequest {
    fn from(listed: Listed) -> Self {
        Self {
            number: listed.number,
            title: listed.title,
            url: listed.url,
            state: listed.state,
            draft: listed.is_draft,
            merged_at: listed.merged_at.unwrap_or_default(),
            branch: listed.head_ref_name,
            checks: None,
        }
    }
}

/// The PR that ships a ticket: the one its worker named, else a merged one, else an open one.
fn pick(listed: Vec<Listed>, ticket: &str, named: &str) -> Option<Listed> {
    // A bare search for TRA-797 also returns PR #797, so the id must be in the title or the branch.
    let id = ticket.splitn(2, '-').map(regex_lite::escape).collect::<Vec<_>>().join("[- ]");
    let names_ticket = RegexBuilder::new(&format!("(^|[^a-z0-9]){id}([^0-9]|$)")).case_insensitive(true).build().ok()?;
    let candidates: Vec<_> = listed
        .into_iter()
        .filter(|pr| names_ticket.is_match(&pr.title) || names_ticket.is_match(&pr.head_ref_name))
        .filter(|pr| !pr.head_ref_name.starts_with("verify/"))
        .collect();

    let rank = |pr: &Listed| match pr.state {
        _ if pr.url == named => 0,
        PrState::Merged => 1,
        PrState::Open => 2,
        PrState::Closed => 3,
    };
    candidates.into_iter().min_by_key(rank)
}

async fn find_pull_request(repo: &str, ticket: &str, named: &str) -> Option<PullRequest> {
    let fields = "number,title,url,state,isDraft,mergedAt,headRefName";
    let arguments = ["pr", "list", "--repo", repo, "--state", "all", "--limit", "20", "--search", ticket, "--json", fields];
    let printed = output_of("gh", &arguments, &[]).await?;
    let mut found: PullRequest = pick(serde_json::from_str(&printed).ok()?, ticket, named)?.into();
    if found.state == PrState::Open {
        found.checks = read_checks(repo, found.number).await;
    }
    Some(found)
}

async fn read_checks(repo: &str, number: u64) -> Option<Checks> {
    let (owner, name) = repo.split_once('/')?;
    let query = format!("query={PR_QUERY}");
    let (owner, name, number) = (format!("owner={owner}"), format!("name={name}"), format!("n={number}"));
    let arguments = ["api", "graphql", "-f", &query, "-F", &owner, "-F", &name, "-F", &number];
    parse_checks(&output_of("gh", &arguments, &[]).await?)
}

/// The run's own repo, else the one a worker's PR is in.
fn repo_of_live_run(state: &State) -> Option<String> {
    let named = state.run.as_ref().map(|run| run.github.clone()).filter(|repo| !repo.is_empty());
    named.or_else(|| {
        state.workers.values().find_map(|worker| {
            let (repo, _) = worker.pr.split_once("github.com/")?.1.split_once("/pull/")?;
            (repo.split('/').filter(|part| !part.is_empty()).count() == 2).then(|| repo.to_owned())
        })
    })
}

/// Reads every ticket's PR once and saves what changed.
pub async fn refresh(store: &Store) {
    let Some((repo, tickets)) = ({
        let state = store.read();
        let planned = state.run.iter().flat_map(|run| &run.tickets);
        let tickets: Vec<_> = planned
            .map(|planned| (planned.ticket.clone(), state.workers.get(&planned.ticket).map_or_default(|worker| worker.pr.clone())))
            .collect();
        repo_of_live_run(&state).map(|repo| (repo, tickets))
    }) else {
        return;
    };

    for (ticket, named) in tickets {
        let Some(found) = find_pull_request(&repo, &ticket, &named).await else { continue };
        if store.read().prs.get(&ticket).is_some_and(|before| found.settled(before) == *before) {
            continue;
        }
        let saved = store.change(|state| {
            record(state, &ticket, &found);
            Ok(())
        });
        if let Err(refusal) = saved {
            eprintln!("could not save the PR of {ticket}: {refusal:?}");
        }
    }
}

impl PullRequest {
    /// This reading with an unknown conflict filled in from the last one, as long as that was for the same commit.
    fn settled(&self, before: &Self) -> Self {
        let mut next = self.clone();
        if let Some(checks) = next.checks.as_mut().filter(|checks| checks.conflict.is_none()) {
            let last = before.checks.as_ref().filter(|last| last.head == checks.head);
            checks.conflict = Some(last.and_then(|last| last.conflict).unwrap_or(false));
        }
        next
    }
}

fn record(state: &mut State, ticket: &str, found: &PullRequest) {
    let before = state.prs.get(ticket).cloned().unwrap_or_default();
    let next = found.settled(&before);
    if next.state == PrState::Merged && before.state != PrState::Merged {
        state.log_event(ticket, "merged", "Merged", format!("#{}", next.number));
    }
    state.prs.insert(ticket.to_owned(), next);
}

#[cfg(test)]
mod tests {
    use serde_json::{Value, json};

    use super::*;

    fn bot(description: &str) -> Check {
        Check::StatusContext { context: "CodeRabbit".to_owned(), state: "SUCCESS".to_owned(), description: Some(description.to_owned()) }
    }

    #[test]
    fn no_bot_check_once_ci_has_finished_means_the_repo_runs_no_review_bot() {
        assert_eq!(review_bot(&[], &[], None, true), ReviewBot::None);
        assert_eq!(review_bot(&[], &[], None, false), ReviewBot::Waiting);
    }

    #[test]
    fn the_bots_own_check_says_what_it_did_whatever_ci_does() {
        assert_eq!(review_bot(&[], &[], Some(&bot("Review in progress")), true), ReviewBot::Waiting);
        assert_eq!(review_bot(&[], &[], Some(&bot("Review rate limited")), true), ReviewBot::Limited);
        assert_eq!(review_bot(&[], &[], Some(&bot("Review completed")), false), ReviewBot::Reviewed);
    }

    fn reply(checks: &Value, threads: &Value) -> String {
        json!({"data": {"repository": {"pullRequest": {
            "mergeable": "UNKNOWN", "headRefOid": "0123456789abcdef",
            "commits": {"nodes": [{"commit": {"statusCheckRollup": {"contexts": {"nodes": checks}}}}]},
            "reviews": {"nodes": [{"author": null}]}, "comments": {"nodes": []}, "reviewThreads": {"nodes": threads},
        }}}})
        .to_string()
    }

    #[test]
    fn the_bots_check_is_left_out_of_ci() {
        let checks = json!([
            {"__typename": "CheckRun", "name": "test", "status": "COMPLETED", "conclusion": "FAILURE"},
            {"__typename": "CheckRun", "name": "lint", "status": "IN_PROGRESS", "conclusion": null},
            {"__typename": "StatusContext", "context": "CodeRabbit", "state": "SUCCESS", "description": "Review skipped"},
        ]);
        let read = parse_checks(&reply(&checks, &json!([]))).unwrap();
        assert_eq!((read.ci, read.failing, read.bot), (Ci::Failing, vec!["test".to_owned()], ReviewBot::Skipped));
        assert_eq!((read.conflict, read.head.as_str()), (None, "01234567"));
    }

    #[test]
    fn a_review_thread_reads_as_a_finding() {
        let body = "_Potential issue_ | _Major_\n\n**Guard the empty list.**\n\nDetails.";
        let threads = json!([
            {"isResolved": false, "path": "src/a.ts", "line": 7, "comments": {"nodes": [{"author": {"login": "coderabbitai"}, "body": body, "url": "u"}]}},
            {"isResolved": true, "path": "src/b.ts", "line": null, "comments": {"nodes": [{"author": null, "body": "<b>please</b> `rename`", "url": ""}]}},
        ]);
        let read = parse_checks(&reply(&json!([]), &threads)).unwrap();
        assert_eq!((read.threads, read.ci), (1, Ci::None));
        let items: Vec<_> =
            read.items.iter().map(|item| (item.claim.as_str(), item.anchor.as_str(), item.severity, item.outcome)).collect();
        assert_eq!(
            items,
            [
                ("Guard the empty list.", "src/a.ts:7", Severity::Major, Outcome::Open),
                ("please rename", "src/b.ts", Severity::Note, Outcome::Fixed),
            ]
        );
    }

    fn listed(number: u64, title: &str, branch: &str, state: PrState) -> Listed {
        Listed {
            number,
            title: title.to_owned(),
            url: format!("https://github.com/a/b/pull/{number}"),
            state,
            is_draft: false,
            merged_at: None,
            head_ref_name: branch.to_owned(),
        }
    }

    #[test]
    fn the_ticket_must_be_in_the_title_or_the_branch() {
        let found = vec![
            listed(797, "Unrelated", "fix/other", PrState::Merged),
            listed(1, "TRA-7970 another", "tra-7970", PrState::Merged),
            listed(2, "Check it", "verify/tra-797", PrState::Merged),
            listed(3, "Totals", "feat/tra-797-totals", PrState::Open),
        ];
        assert_eq!(pick(found, "TRA-797", "").map(|pr| pr.number), Some(3));
    }

    #[test]
    fn the_pr_its_worker_named_wins_then_a_merged_one() {
        let found = vec![
            listed(1, "TRA-1", "a", PrState::Closed),
            listed(2, "TRA-1", "b", PrState::Open),
            listed(3, "TRA-1", "c", PrState::Merged),
        ];
        assert_eq!(pick(found.clone(), "TRA-1", "").map(|pr| pr.number), Some(3));
        assert_eq!(pick(found, "TRA-1", "https://github.com/a/b/pull/2").map(|pr| pr.number), Some(2));
    }

    #[test]
    fn an_unknown_conflict_keeps_the_last_answer_for_the_same_commit() {
        let reading = |head: &str, conflict| PullRequest {
            checks: Some(Checks { head: head.to_owned(), conflict, ..Checks::default() }),
            ..PullRequest::default()
        };
        let conflict = |pr: PullRequest| pr.checks.unwrap().conflict;
        assert_eq!(conflict(reading("a", None).settled(&reading("a", Some(true)))), Some(true));
        assert_eq!(conflict(reading("b", None).settled(&reading("a", Some(true)))), Some(false));
    }

    #[test]
    fn a_merge_is_recorded_once() {
        let mut state = State::default();
        for _ in 0..2 {
            record(&mut state, "T-1", &PullRequest { number: 5, state: PrState::Merged, ..PullRequest::default() });
        }
        assert_eq!(state.events["T-1"].len(), 1);
    }
}
