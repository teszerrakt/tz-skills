//! A decision is an answered question. The user can change one afterwards, from the page or the orchestrator's chat.

use crate::fields::Fields;
use crate::questions::ORCHESTRATOR_TICKET;
use crate::refusal::{Refusal, Result};
use crate::state::{Decision, Delivery, FollowUp, PastChoice, Revision, State, Worker};
use crate::store::short_id;
use crate::time::now;

pub fn revise(state: &mut State, id: &str, body: &Fields) -> Result<Decision> {
    let decision = state.decisions.iter_mut().find(|decision| decision.id == id).ok_or_else(|| Refusal::not_found("no such decision"))?;
    let choice = body.text("choice", 400);
    let note = body.text("note", 2000);
    if choice.is_empty() {
        return Err(Refusal::bad_request("choice is required"));
    }
    if choice == decision.choice {
        return Err(Refusal::bad_request("that is already the answer"));
    }

    let at = now();
    // No status call ever reads the orchestrator's outbox, and a finished worker makes none,
    // so for those the changed answer becomes a follow-up instead.
    let nobody_will_read = decision.ticket == ORCHESTRATOR_TICKET || state.workers.get(&decision.ticket).is_some_and(Worker::is_finished);

    let was = std::mem::replace(&mut decision.choice, choice.clone());
    let past_note = std::mem::replace(&mut decision.note, note.clone());
    let decided_at = decision.revised_at.replace(at.clone()).unwrap_or_else(|| decision.at.clone());
    decision.history.push(PastChoice { choice: was.clone(), note: past_note, at: decided_at });
    decision.delivery = Some(if nobody_will_read { Delivery::FollowUp } else { Delivery::Sent });
    decision.read_at = None;
    let decision = decision.clone();

    if nobody_will_read {
        let because = if note.is_empty() { String::new() } else { format!(" {note}") };
        let sentence =
            format!("Changed answer after the work was done. \"{}\" was \"{was}\", now \"{choice}\".{because}", decision.question);
        state.follow_ups.push(FollowUp {
            id: short_id(),
            ticket: decision.ticket.clone(),
            sentence,
            at,
            from_decision: Some(decision.id.clone()),
            ..FollowUp::default()
        });
    } else {
        state.outbox.entry(decision.ticket.clone()).or_default().push(Revision {
            decision: decision.id.clone(),
            question: decision.question.clone(),
            was: was.clone(),
            choice: choice.clone(),
            note,
            at,
        });
    }

    let detail = format!("{} (was: {was})", decision.question);
    state.log_event(&decision.ticket, "changed", format!("You changed an answer: {choice}"), detail);
    Ok(decision)
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;
    use crate::fields::body;
    use crate::{questions, workers};

    fn decided(state: &mut State, ticket: &str) -> String {
        let question = questions::ask(state, &body(json!({"ticket": ticket, "question": "Go?", "options": ["Yes", "No"]}))).unwrap();
        questions::answer_from_request(state, &question.id, &body(json!({"choice": "Yes"}))).unwrap();
        question.id
    }

    #[test]
    fn a_running_worker_hears_about_the_change_at_its_next_status() {
        let mut state = State::default();
        let id = decided(&mut state, "T-1");
        revise(&mut state, &id, &body(json!({"choice": "No", "note": "too slow"}))).unwrap();

        let heard = workers::record_status(&mut state, &body(json!({"ticket": "T-1", "step": "3/12"}))).unwrap().revisions;
        assert_eq!((heard[0].was.as_str(), heard[0].choice.as_str(), heard[0].note.as_str()), ("Yes", "No", "too slow"));
        assert_eq!(state.decisions[0].delivery, Some(Delivery::Read));
        assert!(state.outbox.is_empty());
    }

    #[test]
    fn a_change_nobody_will_read_becomes_a_follow_up() {
        let mut state = State::default();
        let id = decided(&mut state, "");
        let decision = revise(&mut state, &id, &body(json!({"choice": "No"}))).unwrap();
        assert_eq!(decision.delivery, Some(Delivery::FollowUp));
        assert_eq!(state.follow_ups[0].sentence, r#"Changed answer after the work was done. "Go?" was "Yes", now "No"."#);
    }

    #[test]
    fn the_same_answer_again_is_refused() {
        let mut state = State::default();
        let id = decided(&mut state, "T-1");
        assert!(revise(&mut state, &id, &body(json!({"choice": "Yes"}))).is_err());
        assert!(state.decisions[0].history.is_empty());
    }
}
