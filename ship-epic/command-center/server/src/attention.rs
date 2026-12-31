//! What the orchestrator must act on now. Each item has a stable key, so `ship-ui watch` prints it once.
//! A finished worker whose PR later gets review threads, red CI or a conflict does not wake by itself.

use std::time::Duration;

use jiff::Timestamp;
use serde::{Deserialize, Serialize};

use crate::config::NO_BOT_AFTER;
use crate::state::{Checks, Ci, Outcome, PrState, PullRequest, ReviewBot, State, StopReason, Worker};
use crate::time::since;

#[derive(Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Item {
    pub key: String,
    pub line: String,
}

pub fn attention(state: &State, quiet_after: Duration, at: Timestamp) -> Vec<Item> {
    let questions = state.open_questions().map(|question| Item {
        key: format!("q:{}", question.id),
        line: format!("question {} from {}: {}", question.id, question.ticket, question.question),
    });
    let passed = state.open_questions().filter_map(|question| {
        let to = &question.passed.as_ref()?.to;
        let (id, ticket) = (&question.id, &question.ticket);
        Some(Item { key: format!("passed:{id}"), line: format!("passed {id}: {ticket} waits for the {to}; the rest of the run goes on") })
    });
    let workers = state.workers.iter().flat_map(|(ticket, worker)| {
        let look = Look { state, ticket, worker, pr: state.prs.get(ticket), at };
        let mut items = look.finished_but_needed();
        items.extend(look.review_settled());
        items.extend(look.next_in_line());
        items.extend(look.fixes_asked());
        items.extend(look.stopped());
        items.extend(look.quiet(quiet_after));
        items
    });
    questions.chain(passed).chain(workers).collect()
}

/// One worker, with what GitHub says about its PR.
struct Look<'a> {
    state: &'a State,
    ticket: &'a str,
    worker: &'a Worker,
    pr: Option<&'a PullRequest>,
    at: Timestamp,
}

impl Look<'_> {
    fn open_pr(&self) -> Option<&PullRequest> {
        self.pr.filter(|pr| pr.state == PrState::Open)
    }

    fn checked_pr(&self) -> Option<(&PullRequest, &Checks)> {
        let pr = self.open_pr()?;
        Some((pr, pr.checks.as_ref()?))
    }

    fn ahead(&self) -> Option<(&str, Option<&PullRequest>)> {
        let after = self.state.ahead_of(self.ticket)?;
        Some((after, self.state.prs.get(after)))
    }

    /// A finished worker's PR that needs it back: open threads, red CI, or a conflict.
    fn finished_but_needed(&self) -> Vec<Item> {
        let Some((pr, checks)) = self.checked_pr().filter(|_| self.worker.stopped == Some(StopReason::Done)) else { return Vec::new() };
        let (ticket, number) = (self.ticket, pr.number);
        let mut items = Vec::new();
        if checks.threads > 0 {
            items.push(Item {
                key: format!("threads:{ticket}:{}", checks.threads),
                line: format!("resume {ticket}: {} review {} open on #{number}", checks.threads, threads_word(checks.threads)),
            });
        }
        if checks.ci == Ci::Failing {
            items.push(Item {
                key: format!("ci:{ticket}:{}", checks.failing.join(",")),
                line: format!("resume {ticket}: CI failing on #{number} ({})", checks.failing.join(", ")),
            });
        }
        // A PR whose predecessor is still open re-conflicts at that merge, so syncing it now is paid for twice.
        let ahead_still_open = matches!(self.ahead(), Some((_, Some(ahead))) if ahead.state == PrState::Open);
        if checks.conflict == Some(true) && !ahead_still_open {
            let target = self.state.run.as_ref().map_or("", |run| run.target.as_str());
            let base = if target.is_empty() { "its base branch" } else { target };
            items.push(Item {
                key: format!("conflict:{ticket}:{}", checks.head),
                line: format!("resume {ticket}: #{number} conflicts with {base}"),
            });
        }
        items
    }

    /// A worker that handed its review wait to the command center, once the bot has finished and CI has stopped running.
    fn review_settled(&self) -> Option<Item> {
        let (pr, checks) = self.checked_pr().filter(|_| self.worker.stopped == Some(StopReason::Review))?;
        if checks.ci == Ci::Running {
            return None;
        }
        let bot = match checks.bot {
            ReviewBot::Waiting => return None,
            // CI can finish before the bot posts its check at all, which reads as no bot.
            ReviewBot::None if since(&self.worker.at, self.at).is_some_and(|ago| ago < NO_BOT_AFTER) => return None,
            ReviewBot::None => "no review bot",
            ReviewBot::Reviewed => "review bot finished",
            ReviewBot::Limited => "review bot rate limited",
            ReviewBot::Skipped => "review bot skipped it",
        };
        let threads = match checks.threads {
            0 => String::new(),
            open => format!(", {open} {} open", threads_word(open)),
        };
        Some(Item {
            key: format!("review:{}:{}", self.ticket, self.worker.at),
            line: format!("resume {}: {bot} on #{}, CI {}{threads}", self.ticket, pr.number, checks.ci),
        })
    }

    /// A draft held for the orchestrator: a `held` line on each stop, and one `next` line once the ticket ahead has merged.
    fn next_in_line(&self) -> Vec<Item> {
        let held = self.worker.stopped == Some(StopReason::HeldDraft);
        let Some(pr) = self.open_pr().filter(|pr| held && pr.draft) else { return Vec::new() };
        let ticket = self.ticket;
        let mut items = vec![Item {
            key: format!("held:{ticket}:{}", self.worker.at),
            line: format!("held {ticket}: #{} is a draft; review it, or mark it ready when its turn comes", pr.number),
        }];
        if let Some((after, Some(ahead))) = self.ahead()
            && ahead.state == PrState::Merged
        {
            items.push(Item {
                // Keyed on the merge, so a session stopping again after its bring-over does not ask for a second one.
                key: format!("next:{ticket}:{after}:{}", ahead.merged_at),
                line: format!("next {ticket}: {after} merged; bring #{} over, review it, then mark it ready", pr.number),
            });
        }
        items
    }

    fn fixes_asked(&self) -> impl Iterator<Item = Item> {
        let settled = |outcome| matches!(outcome, Outcome::Fixed | Outcome::Accepted | Outcome::Withdrawn);
        let mine = self.state.findings.iter().filter(move |finding| finding.ticket == self.ticket && !settled(finding.outcome));
        mine.filter_map(|finding| {
            let asked = finding.fix_asked.as_ref()?;
            let note = match finding.fix_note.as_deref() {
                None | Some("") => String::new(),
                Some(note) => format!(" (note: {note})"),
            };
            Some(Item {
                key: format!("fix:{}:{}:{asked}", self.ticket, finding.id),
                line: format!("resume {}: the user asked to fix {}: {}{note}", self.ticket, finding.id, finding.claim),
            })
        })
    }

    fn doing(&self) -> &str {
        if self.worker.doing.is_empty() { "no detail" } else { &self.worker.doing }
    }

    fn stopped(&self) -> Option<Item> {
        let reason = self.worker.stopped?;
        if matches!(reason, StopReason::Done | StopReason::Question | StopReason::Review | StopReason::HeldDraft) {
            return None;
        }
        Some(Item {
            key: format!("stopped:{}:{reason}:{}", self.ticket, self.worker.at),
            line: format!("{} stopped: {reason} ({})", self.ticket, self.doing()),
        })
    }

    /// Never a `resume` line: the session may be mid-step, and resuming a live session starts a copy of it.
    fn quiet(&self, quiet_after: Duration) -> Option<Item> {
        let merged = self.pr.is_some_and(|pr| pr.state == PrState::Merged);
        let silent = since(&self.worker.at, self.at).filter(|silent| *silent > quiet_after)?;
        if self.worker.stopped.is_some() || merged {
            return None;
        }
        let minutes = (silent.as_secs() + 30) / 60;
        let step = if self.worker.step.is_empty() { "?" } else { &self.worker.step };
        Some(Item {
            key: format!("quiet:{}:{}", self.ticket, self.worker.at),
            line: format!("quiet {}: no update for {minutes} min at step {step} ({})", self.ticket, self.doing()),
        })
    }
}

fn threads_word(count: usize) -> &'static str {
    if count == 1 { "thread" } else { "threads" }
}

#[cfg(test)]
mod tests {
    use jiff::ToSpan;

    use super::*;
    use crate::state::{Run, RunTicket};

    const TICKET: &str = "TEST-1";
    const HANDED_OFF_AT: &str = "2026-10-27T01:31:00.000Z";
    const HELD: &str = "held TEST-1: #34 is a draft; review it, or mark it ready when its turn comes";

    fn items(state: &State, minutes_later: i64) -> Vec<Item> {
        let at: Timestamp = HANDED_OFF_AT.parse().unwrap();
        attention(state, Duration::from_mins(30), at + minutes_later.minutes())
    }

    fn lines(state: &State, minutes_later: i64) -> Vec<String> {
        items(state, minutes_later).into_iter().map(|item| item.line).collect()
    }

    fn stopped_with(stopped: StopReason, checks: Checks) -> State {
        let mut state = State::default();
        let worker = Worker { step: "12/12".to_owned(), stopped: Some(stopped), at: HANDED_OFF_AT.to_owned(), ..Worker::named(TICKET) };
        state.workers.insert(TICKET.to_owned(), worker);
        state.prs.insert(TICKET.to_owned(), PullRequest { number: 34, checks: Some(checks), ..PullRequest::default() });
        state
    }

    fn handed_off(checks: Checks) -> State {
        stopped_with(StopReason::Review, checks)
    }

    fn green(bot: ReviewBot) -> Checks {
        Checks { ci: Ci::Green, bot, conflict: Some(false), head: "abc".to_owned(), ..Checks::default() }
    }

    #[test]
    fn a_handed_off_review_wakes_the_worker_once_the_bot_and_ci_have_finished() {
        let state = handed_off(Checks { threads: 3, ..green(ReviewBot::Reviewed) });
        assert_eq!(lines(&state, 6), ["resume TEST-1: review bot finished on #34, CI green, 3 threads open"]);
    }

    #[test]
    fn it_stays_quiet_while_the_bot_or_ci_is_still_running() {
        assert_eq!(lines(&handed_off(green(ReviewBot::Waiting)), 6), [] as [std::string::String; 0]);
        assert_eq!(lines(&handed_off(Checks { ci: Ci::Running, ..green(ReviewBot::Reviewed) }), 6), [] as [std::string::String; 0]);
    }

    #[test]
    fn no_bot_check_reads_as_no_bot_only_ten_minutes_after_the_hand_off() {
        let state = handed_off(green(ReviewBot::None));
        assert_eq!(lines(&state, 5), [] as [std::string::String; 0]);
        assert_eq!(lines(&state, 11), ["resume TEST-1: no review bot on #34, CI green"]);
    }

    #[test]
    fn a_rate_limited_review_wakes_the_worker_too_since_it_has_to_run_the_fallback() {
        let state = handed_off(Checks { ci: Ci::Failing, failing: vec!["test".to_owned()], ..green(ReviewBot::Limited) });
        assert_eq!(lines(&state, 6), ["resume TEST-1: review bot rate limited on #34, CI failing"]);
    }

    #[test]
    fn a_review_hand_off_is_neither_a_stop_nor_a_quiet_worker() {
        assert_eq!(lines(&handed_off(green(ReviewBot::Waiting)), 90), [] as [std::string::String; 0]);
    }

    /// TEST-1's PR as a held draft that merges after TEST-0, whose own PR is in the given state.
    fn held_after(after: &str, ahead: PrState) -> State {
        let mut state = stopped_with(StopReason::HeldDraft, green(ReviewBot::Waiting));
        state.prs[TICKET].draft = true;
        let planned = RunTicket { ticket: TICKET.to_owned(), after: after.to_owned(), ..RunTicket::default() };
        state.run = Some(Run { id: "r".to_owned(), target: "main".to_owned(), tickets: vec![planned], ..Run::default() });
        let merged_at = "2026-10-27T01:40:00.000Z".to_owned();
        state.prs.insert("TEST-0".to_owned(), PullRequest { number: 33, state: ahead, merged_at, ..PullRequest::default() });
        state
    }

    #[test]
    fn a_held_draft_is_next_in_line_once_the_ticket_it_merges_after_has_merged() {
        let state = held_after("TEST-0", PrState::Merged);
        assert_eq!(lines(&state, 1), [HELD, "next TEST-1: TEST-0 merged; bring #34 over, review it, then mark it ready"]);
    }

    #[test]
    fn a_held_draft_gets_no_next_line_while_the_ticket_ahead_is_open_or_when_it_has_none() {
        assert_eq!(lines(&held_after("TEST-0", PrState::Open), 90), [HELD]);
        assert_eq!(lines(&held_after("", PrState::Merged), 90), [HELD]);
    }

    #[test]
    fn a_held_draft_stopping_again_after_its_bring_over_keeps_the_same_next_key() {
        let next_key = |state: &State| items(state, 40).into_iter().map(|item| item.key).find(|key| key.starts_with("next:"));
        let mut state = held_after("TEST-0", PrState::Merged);
        let first = next_key(&state);
        state.workers[TICKET].at = "2026-10-27T02:00:00.000Z".to_owned();
        assert!(first.is_some());
        assert_eq!(next_key(&state), first);
    }

    #[test]
    fn a_pr_already_ready_or_merged_is_no_held_draft() {
        let mut ready = held_after("TEST-0", PrState::Merged);
        ready.prs[TICKET].draft = false;
        assert_eq!(lines(&ready, 1), [] as [std::string::String; 0]);

        let mut merged = held_after("TEST-0", PrState::Merged);
        merged.prs[TICKET].state = PrState::Merged;
        assert_eq!(lines(&merged, 1), [] as [std::string::String; 0]);
    }

    #[test]
    fn a_conflict_waits_while_the_pr_ahead_of_it_is_still_open() {
        let mut state = held_after("TEST-0", PrState::Open);
        state.workers[TICKET].stopped = Some(StopReason::Done);
        state.prs[TICKET].checks = Some(Checks { conflict: Some(true), ..green(ReviewBot::Waiting) });
        assert_eq!(lines(&state, 1), [] as [std::string::String; 0]);
        state.prs["TEST-0"].state = PrState::Merged;
        assert_eq!(lines(&state, 1), ["resume TEST-1: #34 conflicts with main"]);
    }

    #[test]
    fn a_worker_with_no_update_for_half_an_hour_is_quiet_unless_its_pr_merged() {
        let mut state = stopped_with(StopReason::Done, green(ReviewBot::Reviewed));
        state.workers[TICKET].stopped = None;
        assert_eq!(lines(&state, 30), [] as [std::string::String; 0]);
        assert_eq!(lines(&state, 31), ["quiet TEST-1: no update for 31 min at step 12/12 (no detail)"]);
        state.prs[TICKET].state = PrState::Merged;
        assert_eq!(lines(&state, 31), [] as [std::string::String; 0]);
    }
}
