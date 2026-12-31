//! A worker is the session shipping one ticket. It reports its step with `ship-ui status`.

use crate::desktop::toast::{EventToast, Toast};
use crate::fields::Fields;
use crate::findings::one_of;
use crate::refusal::{Refusal, Result};
use crate::state::{Delivery, Revision, State, StopReason, Worker};
use crate::time::{clock, now};

pub struct Recorded {
    pub worker: Worker,
    /// Answers the user changed since this worker last checked in.
    pub revisions: Vec<Revision>,
    /// A toast worth showing for this status, if any.
    pub toast: Option<Toast>,
}

pub fn record_status(state: &mut State, body: &Fields) -> Result<Recorded> {
    let ticket = body.text("ticket", 40);
    if ticket.is_empty() {
        return Err(Refusal::bad_request("ticket is required"));
    }
    let stopped: Option<StopReason> = one_of(body, "stopped")?;

    let run = state.run_for(&ticket, body.text("run", 40));
    let worker = state.workers.entry(ticket.clone()).or_insert_with(|| Worker::named(&ticket));
    let before = (worker.step.clone(), worker.doing.clone(), worker.stopped);

    worker.run = run;
    worker.doing = body.text("doing", 400);
    worker.stopped = stopped;
    worker.at = now();
    if worker.started_at.is_empty() {
        worker.started_at.clone_from(&worker.at);
    }
    let kept_when_left_out = [
        (&mut worker.step, body.text("step", 40)),
        (&mut worker.pr, body.text("pr", 300)),
        (&mut worker.model, body.text("model", 60)),
        (&mut worker.effort, body.text("effort", 20)),
    ];
    for (field, value) in kept_when_left_out {
        if !value.is_empty() {
            *field = value;
        }
    }
    let worker = worker.clone();

    if before != (worker.step.clone(), worker.doing.clone(), worker.stopped) {
        let (kind, summary) = match stopped {
            Some(reason) => (reason.into(), format!("Stopped: {reason}")),
            None if worker.doing.is_empty() => ("step", "Working".to_owned()),
            None => ("step", worker.doing.clone()),
        };
        let detail = if worker.step.is_empty() { String::new() } else { format!("step {}", worker.step) };
        state.log_event(&ticket, kind, summary, detail);
    }

    let revisions = deliver_revisions(state, &worker);
    Ok(Recorded { toast: toast_for(&worker), worker, revisions })
}

/// The status call is the only moment a running worker can hear about a changed answer.
fn deliver_revisions(state: &mut State, worker: &Worker) -> Vec<Revision> {
    let revisions = state.outbox.shift_remove(&worker.ticket).unwrap_or_default();
    for revision in &revisions {
        if let Some(decision) = state.decisions.iter_mut().find(|decision| decision.id == revision.decision) {
            decision.delivery = Some(Delivery::Read);
            decision.read_at = Some(worker.at.clone());
        }
        state.log_event(&worker.ticket, "read", "Worker read your changed answer", &revision.choice);
    }
    revisions
}

fn toast_for(worker: &Worker) -> Option<Toast> {
    let ticket = &worker.ticket;
    let event = |state: &str, title: String, body: &str, action: &str| EventToast {
        tag: ticket.clone(),
        state: state.to_owned(),
        time: clock(&worker.at),
        title,
        body: if worker.doing.is_empty() { body.to_owned() } else { worker.doing.clone() },
        action: action.to_owned(),
    };
    let stop = |title: &str, body| Toast::Stop(event("stopped", title.to_owned(), body, "Open in command center"));
    match worker.stopped? {
        StopReason::UsageLimit => Some(stop("Ran out of usage", "The session ended. Its work is safe in the worktree.")),
        StopReason::GateFailed => Some(stop("A check failed", "The worker stopped and will not go on by itself.")),
        StopReason::Merged => Some(Toast::Good(event("merged", format!("{ticket} is merged"), "", "Open"))),
        StopReason::Done => Some(Toast::Good(event("finished", format!("{ticket} finished its steps"), "", "Open"))),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;
    use crate::fields::body;

    #[test]
    fn a_status_keeps_what_it_leaves_out() {
        let mut state = State::default();
        let first = json!({"ticket": "T-1", "step": "3/12", "model": "Opus", "pr": "https://github.com/a/b/pull/1"});
        record_status(&mut state, &body(first)).unwrap();
        record_status(&mut state, &body(json!({"ticket": "T-1", "doing": "tests"}))).unwrap();
        let worker = &state.workers["T-1"];
        assert_eq!((worker.step.as_str(), worker.model.as_str(), worker.doing.as_str()), ("3/12", "Opus", "tests"));
    }

    #[test]
    fn the_same_status_twice_is_one_event() {
        let mut state = State::default();
        for _ in 0..2 {
            record_status(&mut state, &body(json!({"ticket": "T-1", "step": "3/12", "doing": "tests"}))).unwrap();
        }
        assert_eq!(state.events["T-1"].len(), 1);
    }

    #[test]
    fn only_a_stop_worth_seeing_makes_a_toast() {
        let mut state = State::default();
        let mut toast = |stopped: &str| record_status(&mut state, &body(json!({"ticket": "T-1", "stopped": stopped}))).unwrap().toast;
        assert!(matches!(toast("gate-failed"), Some(Toast::Stop(event)) if event.title == "A check failed"));
        assert!(matches!(toast("done"), Some(Toast::Good(event)) if event.title == "T-1 finished its steps"));
        assert!(toast("review").is_none());
        assert!(toast("").is_none());
    }

    #[test]
    fn an_unknown_stop_is_refused_with_the_list() {
        let refused = record_status(&mut State::default(), &body(json!({"ticket": "T-1", "stopped": "bored"})));
        assert!(format!("{:?}", refused.err()).contains("must be one of: question, waiting-slot, usage-limit"));
    }
}
