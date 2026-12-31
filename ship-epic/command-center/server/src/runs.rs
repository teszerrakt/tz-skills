//! A run is what one /ship-epic invocation ships. One run is live; the others are archived under runs/.

use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};

use anyhow::Context;
use indexmap::IndexMap;
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::fields::{Fields, cut};
use crate::refusal::{Refusal, Result};
use crate::state::{Decision, Finding, FollowUp, PullRequest, Question, Review, Revision, Run, RunTicket, State, TicketEvent, Worker};
use crate::store::write_json;
use crate::time::now;

const MAX_TICKETS: usize = 60;
/// Where items that name no run go, when nothing says which run they came from.
const UNNAMED_RUN: &str = "earlier";

/// Records what the run ships. A new run id archives everything that belongs to the run before it.
pub fn start(state: &mut State, body: &Fields, runs_dir: &Path) -> Result<Run> {
    let id = body.text("id", 40);
    if id.is_empty() {
        return Err(Refusal::bad_request("id is required"));
    }

    let started_at = Some(body.text("startedAt", 40)).filter(|at| !at.is_empty()).unwrap_or_else(now);
    let run = Run {
        id,
        title: body.text("title", 200),
        summary: body.text("summary", 600),
        repo: body.text("repo", 80),
        afk: body.flag("afk") == Some(true),
        target: body.text("target", 80),
        place: body.text("where", 120),
        github: body.text("github", 120),
        started_at,
        tickets: body.list("tickets").iter().take(MAX_TICKETS).filter_map(planned_ticket).collect(),
    };

    let previous = state.run.replace(run.clone());
    if previous.as_ref().is_none_or(|before| before.id != run.id) {
        state.sessions.clear();
        // Nobody is at the screen for an --afk run; the switch on the page turns toasts back on.
        state.toasts = !run.afk;
    }
    archive_other_runs(state, previous.as_ref(), runs_dir)?;
    Ok(run)
}

fn planned_ticket(value: &Value) -> Option<RunTicket> {
    let text = |name: &str, max_length| cut(&value[name], max_length);
    let ticket = text("ticket", 40);
    if ticket.is_empty() {
        return None;
    }
    let group = match &value["group"] {
        Value::String(number) => number.parse().ok(),
        number => number.as_u64().and_then(|number| u32::try_from(number).ok()),
    }
    .filter(|group| *group > 0);
    Some(RunTicket { ticket, title: text("title", 200), group: group.unwrap_or(1), after: text("after", 40), url: text("url", 300) })
}

/// A run that is no longer live, with everything that belonged to it.
#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Archive {
    run: Run,
    #[serde(skip_serializing_if = "IndexMap::is_empty")]
    workers: IndexMap<String, Worker>,
    #[serde(skip_serializing_if = "IndexMap::is_empty")]
    prs: IndexMap<String, PullRequest>,
    #[serde(skip_serializing_if = "IndexMap::is_empty")]
    events: IndexMap<String, Vec<TicketEvent>>,
    #[serde(skip_serializing_if = "IndexMap::is_empty")]
    outbox: IndexMap<String, Vec<Revision>>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    follow_ups: Vec<FollowUp>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    questions: Vec<Question>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    decisions: Vec<Decision>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    findings: Vec<Finding>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    reviews: Vec<Review>,
}

impl Archive {
    /// Adds what left the live state to what the archive already held.
    fn absorb(&mut self, moved: Self) {
        self.workers.extend(moved.workers);
        self.prs.extend(moved.prs);
        self.events.extend(moved.events);
        self.outbox.extend(moved.outbox);
        self.follow_ups.extend(moved.follow_ups);
        self.questions.extend(moved.questions);
        self.decisions.extend(moved.decisions);
        self.findings.extend(moved.findings);
        self.reviews.extend(moved.reviews);
    }
}

/// Sorts what leaves the live state into one archive per run.
struct Leaving<'a> {
    /// The tickets that stay, and the live run's id.
    live_tickets: HashSet<String>,
    live_run: String,
    run_of_worker: HashMap<String, String>,
    previous: Option<&'a Run>,
    archives: IndexMap<String, Archive>,
}

impl Leaving<'_> {
    fn is_live(&self, run: &str, ticket: &str) -> bool {
        run == self.live_run || (run.is_empty() && self.live_tickets.contains(ticket))
    }

    /// The run an item names, else its ticket's worker's run, else the run being replaced.
    fn archive_for(&mut self, run: &str, ticket: &str) -> &mut Archive {
        let worker_run = self.run_of_worker.get(ticket).map_or("", String::as_str);
        let previous = self.previous.map_or(UNNAMED_RUN, |run| run.id.as_str());
        let id = [run, worker_run, previous].into_iter().find(|id| !id.is_empty()).unwrap_or(UNNAMED_RUN);
        self.archives.entry(id.to_owned()).or_default()
    }

    fn move_keyed<T>(&mut self, items: &mut IndexMap<String, T>, part: impl Fn(&mut Archive) -> &mut IndexMap<String, T>) {
        let live = &self.live_tickets;
        let gone: Vec<_> = items.extract_if(.., |ticket, _| !live.contains(ticket)).collect();
        for (ticket, item) in gone {
            part(self.archive_for("", &ticket)).insert(ticket, item);
        }
    }

    fn move_listed<T: Belongs>(&mut self, items: &mut Vec<T>, part: impl Fn(&mut Archive) -> &mut Vec<T>) {
        let gone: Vec<_> = items.extract_if(.., |item| !item.is_kept() && !self.is_live(item.run(), item.ticket())).collect();
        for item in gone {
            part(self.archive_for(item.run(), item.ticket())).push(item);
        }
    }
}

/// An item that names its ticket, and usually its run.
trait Belongs {
    fn ticket(&self) -> &str;
    fn run(&self) -> &str;
    /// Whether it stays in the live state whatever run it is from.
    fn is_kept(&self) -> bool {
        false
    }
}

impl Belongs for Question {
    fn ticket(&self) -> &str {
        &self.ticket
    }
    fn run(&self) -> &str {
        &self.run
    }
    /// Its worker still waits for the answer.
    fn is_kept(&self) -> bool {
        self.answer.is_none()
    }
}

impl Belongs for FollowUp {
    fn ticket(&self) -> &str {
        &self.ticket
    }
    fn run(&self) -> &'static str {
        ""
    }
}

macro_rules! belongs_by_fields {
    ($($item:ty),*) => {$(
        impl Belongs for $item {
            fn ticket(&self) -> &str {
                &self.ticket
            }
            fn run(&self) -> &str {
                &self.run
            }
        }
    )*};
}
belongs_by_fields!(Decision, Finding, Review);

/// Moves everything that is not the live run's into runs/<id>.json, so the page never lists another run's workers.
/// Returns whether anything moved.
pub fn archive_other_runs(state: &mut State, previous: Option<&Run>, runs_dir: &Path) -> anyhow::Result<bool> {
    let Some(live_run) = &state.run else { return Ok(false) };

    let planned = live_run.tickets.iter().map(|ticket| ticket.ticket.clone());
    let working = state.workers.values().filter(|worker| worker.run == live_run.id).map(|worker| worker.ticket.clone());
    let mut leaving = Leaving {
        live_tickets: planned.chain(working).collect(),
        live_run: live_run.id.clone(),
        run_of_worker: state.workers.iter().map(|(ticket, worker)| (ticket.clone(), worker.run.clone())).collect(),
        previous,
        archives: IndexMap::new(),
    };

    leaving.move_keyed(&mut state.workers, |archive| &mut archive.workers);
    leaving.move_keyed(&mut state.prs, |archive| &mut archive.prs);
    leaving.move_keyed(&mut state.events, |archive| &mut archive.events);
    leaving.move_keyed(&mut state.outbox, |archive| &mut archive.outbox);
    leaving.move_listed(&mut state.follow_ups, |archive| &mut archive.follow_ups);
    leaving.move_listed(&mut state.questions, |archive| &mut archive.questions);
    leaving.move_listed(&mut state.decisions, |archive| &mut archive.decisions);
    leaving.move_listed(&mut state.findings, |archive| &mut archive.findings);
    leaving.move_listed(&mut state.reviews, |archive| &mut archive.reviews);

    let moved = !leaving.archives.is_empty();
    for (run_id, items) in leaving.archives {
        let mut archive = read_archive(runs_dir, &run_id)?.unwrap_or_default();
        match previous {
            Some(run) if run.id == run_id => archive.run = run.clone(),
            _ if archive.run.id.is_empty() => archive.run.id.clone_from(&run_id),
            _ => {}
        }
        archive.absorb(items);
        write_json(&archive_file(runs_dir, &run_id), &archive)?;
    }
    Ok(moved)
}

fn archive_file(runs_dir: &Path, run_id: &str) -> PathBuf {
    let is_safe = |c: char| c.is_ascii_alphanumeric() || matches!(c, '_' | '.' | '-');
    let name: String = run_id.chars().map(|c| if is_safe(c) { c } else { '_' }).collect();
    runs_dir.join(format!("{name}.json"))
}

fn read_archive(runs_dir: &Path, run_id: &str) -> anyhow::Result<Option<Archive>> {
    let file = archive_file(runs_dir, run_id);
    if !file.exists() {
        return Ok(None);
    }
    let saved = fs::read_to_string(&file).with_context(|| format!("could not read {}", file.display()))?;
    serde_json::from_str(&saved).map(Some).with_context(|| format!("{} is not an archived run", file.display()))
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Listing {
    id: String,
    title: String,
    started_at: String,
    live: bool,
}

/// The live run first, then archived runs, newest first.
pub fn list(live: Option<&Run>, runs_dir: &Path) -> Vec<Listing> {
    let listing = |run: &Run, live| Listing { id: run.id.clone(), title: run.title.clone(), started_at: run.started_at.clone(), live };

    let mut archived: Vec<Listing> = fs::read_dir(runs_dir)
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|entry| read_header(&entry.path()))
        .filter(|run| !run.id.is_empty() && live.is_none_or(|live| live.id != run.id))
        .map(|run| listing(&run, false))
        .collect();
    archived.sort_by(|a, b| b.started_at.cmp(&a.started_at));

    live.map(|run| listing(run, true)).into_iter().chain(archived).collect()
}

/// An archive's run, without its items. A file that cannot be read is left out of the list.
fn read_header(file: &Path) -> Option<Run> {
    #[derive(Deserialize)]
    struct Header {
        run: Run,
    }
    if file.extension()? != "json" {
        return None;
    }
    let header: Header = serde_json::from_str(&fs::read_to_string(file).ok()?).ok()?;
    Some(header.run)
}

pub fn archived(runs_dir: &Path, run_id: &str) -> Result<Archive> {
    read_archive(runs_dir, run_id)?.ok_or_else(|| Refusal::not_found("no such run"))
}

#[cfg(test)]
mod tests {
    use serde_json::json;
    use tempfile::TempDir;

    use super::*;
    use crate::fields::body;
    use crate::questions;
    use crate::state::Theme;

    fn run(id: &str, ticket: &str) -> Fields {
        body(json!({"id": id, "title": format!("Run {id}"), "tickets": [{"ticket": ticket}]}))
    }

    /// A state whose run "one" had one answered and one open question on T-1, then was replaced by run "two".
    fn replaced(folder: &TempDir) -> State {
        let mut state = State::default();
        start(&mut state, &run("one", "T-1"), folder.path()).unwrap();
        state.workers.insert("T-1".to_owned(), Worker { run: "one".to_owned(), ..Worker::named("T-1") });
        let answered = questions::ask(&mut state, &body(json!({"ticket": "T-1", "question": "A?", "options": ["Yes"]}))).unwrap();
        questions::ask(&mut state, &body(json!({"ticket": "T-1", "question": "B?"}))).unwrap();
        questions::answer_from_request(&mut state, &answered.id, &body(json!({"choice": "Yes"}))).unwrap();
        start(&mut state, &run("two", "T-2"), folder.path()).unwrap();
        state
    }

    #[test]
    fn a_new_run_archives_the_one_before_it() {
        let folder = TempDir::new().unwrap();
        let state = replaced(&folder);
        assert!(state.workers.is_empty());
        assert!(state.decisions.is_empty());

        let archive = archived(folder.path(), "one").unwrap();
        assert_eq!(archive.run.title, "Run one");
        assert_eq!(archive.workers.len(), 1);
        assert_eq!(archive.decisions.len(), 1);
        assert_eq!(archive.questions.len(), 1);
    }

    #[test]
    fn an_unanswered_question_stays_since_its_worker_still_waits() {
        let folder = TempDir::new().unwrap();
        let open: Vec<_> = replaced(&folder).open_questions().map(|q| q.question.clone()).collect();
        assert_eq!(open, ["B?"]);
    }

    #[test]
    fn a_second_visit_to_the_same_run_adds_to_its_archive() {
        let folder = TempDir::new().unwrap();
        let mut state = replaced(&folder);
        start(&mut state, &run("one", "T-1"), folder.path()).unwrap();
        questions::ask(&mut state, &body(json!({"ticket": "T-1", "question": "C?", "options": ["No"]}))).unwrap();
        let ids: Vec<_> = state.open_questions().map(|q| q.id.clone()).collect();
        for id in ids {
            questions::answer_from_request(&mut state, &id, &body(json!({"choice": "No"}))).unwrap();
        }
        start(&mut state, &run("two", "T-2"), folder.path()).unwrap();
        assert_eq!(archived(folder.path(), "one").unwrap().questions.len(), 3);
    }

    #[test]
    fn the_live_run_is_listed_first() {
        let folder = TempDir::new().unwrap();
        let state = replaced(&folder);
        let ids: Vec<_> = list(state.run.as_ref(), folder.path()).into_iter().map(|run| (run.id, run.live)).collect();
        assert_eq!(ids, [("two".to_owned(), true), ("one".to_owned(), false)]);
    }

    #[test]
    fn an_unattended_run_starts_with_toasts_off_and_the_next_turns_them_on() {
        let folder = TempDir::new().unwrap();
        let mut state = State::default();
        start(&mut state, &body(json!({"id": "night", "afk": true})), folder.path()).unwrap();
        assert!(!state.toasts);
        start(&mut state, &body(json!({"id": "day"})), folder.path()).unwrap();
        assert!(state.toasts);
    }

    #[test]
    fn the_theme_outlives_a_run() {
        let folder = TempDir::new().unwrap();
        let mut state = State { theme: Theme::Dark, ..State::default() };
        start(&mut state, &run("one", "T-1"), folder.path()).unwrap();
        start(&mut state, &run("two", "T-2"), folder.path()).unwrap();
        assert_eq!(state.theme, Theme::Dark);
    }

    #[test]
    fn a_run_id_cannot_leave_the_runs_folder() {
        assert_eq!(archive_file(Path::new("runs"), "../a/b"), Path::new("runs/.._a_b.json"));
    }
}
