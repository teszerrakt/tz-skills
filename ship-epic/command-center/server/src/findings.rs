//! Reviewer findings on a ticket, the user's ruling on the open ones, and follow-ups.

use std::str::FromStr;

use serde::Serialize;
use strum::VariantNames;

use crate::fields::Fields;
use crate::refusal::{Refusal, Result};
use crate::state::{Finding, FollowUp, Outcome, PastOutcome, Review, Severity, State};
use crate::store::short_id;
use crate::time::now;

#[derive(Debug, Serialize)]
#[serde(untagged)]
pub enum Recorded {
    New(Finding),
    Updated(Finding),
    /// A whole review's result, posted with a verdict and no finding id.
    Verdict(Review),
}

/// Records a finding, or a whole review's verdict when no id is given.
/// One finding per (ticket, run, id): a re-send with the same id updates it.
pub fn record(state: &mut State, body: &Fields) -> Result<Recorded> {
    let ticket = body.text("ticket", 40);
    if ticket.is_empty() {
        return Err(Refusal::bad_request("ticket is required"));
    }
    let run = state.run_for(&ticket, body.text("run", 40));
    let id = body.text("id", 20);
    let by = body.text("by", 60);
    let verdict = body.text("verdict", 60);

    if id.is_empty() {
        if verdict.is_empty() {
            return Err(Refusal::bad_request("id is required, or --verdict alone for a whole review"));
        }
        let review = Review { ticket, run, by, verdict, at: now() };
        state.log_event(&review.ticket, "review", format!("{}: {}", named(&review.by, "A review"), review.verdict), "");
        state.reviews.push(review.clone());
        return Ok(Recorded::Verdict(review));
    }

    let severity: Option<Severity> = one_of(body, "severity")?;
    let outcome: Option<Outcome> = one_of(body, "outcome")?;
    let claim = body.text("claim", 2000);
    let anchor = body.text("anchor", 300);

    let Some(finding) = state.findings.iter_mut().find(|f| f.ticket == ticket && f.run == run && f.id == id) else {
        if claim.is_empty() {
            return Err(Refusal::bad_request("claim is required for a new finding"));
        }
        let finding = Finding {
            ticket,
            run,
            id,
            by,
            claim,
            severity: severity.unwrap_or_default(),
            anchor,
            outcome: outcome.unwrap_or_default(),
            at: now(),
            ..Finding::default()
        };
        let summary = format!("{} {} from {}: {}", finding.id, finding.severity, named(&finding.by, "a review"), finding.outcome);
        state.log_event(&finding.ticket, "finding", summary, &finding.claim);
        state.findings.push(finding.clone());
        return Ok(Recorded::New(finding));
    };

    let changed_to = outcome.filter(|outcome| *outcome != finding.outcome);
    if let Some(outcome) = changed_to {
        finding.settle(outcome);
    }
    if let Some(severity) = severity {
        finding.severity = severity;
    }
    for (field, value) in [(&mut finding.by, by), (&mut finding.claim, claim), (&mut finding.anchor, anchor)] {
        if !value.is_empty() {
            *field = value;
        }
    }
    if !verdict.is_empty() {
        finding.verdict = Some(verdict);
    }
    finding.updated_at = Some(now());

    let finding = finding.clone();
    if let Some(outcome) = changed_to {
        state.log_event(&ticket, "finding", format!("{id} is now {outcome}"), &finding.claim);
    }
    Ok(Recorded::Updated(finding))
}

impl Finding {
    fn settle(&mut self, outcome: Outcome) {
        let at = self.updated_at.clone().unwrap_or_else(|| self.at.clone());
        self.history.push(PastOutcome { outcome: self.outcome, at });
        self.outcome = outcome;
    }
}

fn named<'a>(by: &'a str, otherwise: &'a str) -> &'a str {
    if by.is_empty() { otherwise } else { by }
}

/// A field that takes one word from a fixed list. None when it was left out.
pub fn one_of<T: FromStr + VariantNames>(body: &Fields, name: &str) -> Result<Option<T>> {
    let word = body.text(name, 40);
    if word.is_empty() {
        return Ok(None);
    }
    word.parse().map(Some).map_err(|_| Refusal::bad_request(format!("{name} must be one of: {}", T::VARIANTS.join(", "))))
}

/// The user's ruling on a finding a reviewer left open: accept it as a known gap, or send it back to be fixed.
pub fn rule(state: &mut State, body: &Fields) -> Result<Finding> {
    let (ticket, id, run) = (body.text("ticket", 40), body.text("id", 20), body.text("run", 40));
    let finding = state
        .findings
        .iter_mut()
        .find(|f| f.ticket == ticket && f.id == id && (run.is_empty() || f.run == run))
        .ok_or_else(|| Refusal::not_found("no such finding"))?;

    let at = now();
    let note = body.text("note", 600);
    let summary = match body.text("choice", 20).as_str() {
        "accept" => {
            finding.settle(Outcome::Accepted);
            finding.updated_at = Some(at.clone());
            finding.ruling = Some(note.clone());
            state.follow_ups.push(FollowUp {
                id: short_id(),
                ticket: ticket.clone(),
                sentence: if note.is_empty() { finding.claim.clone() } else { format!("{} {note}", finding.claim) },
                anchor: Some(finding.anchor.clone()),
                at,
                from_finding: Some(id.clone()),
                from_decision: None,
            });
            format!("You accepted {id} for now")
        }
        "fix" => {
            finding.fix_asked = Some(at.clone());
            finding.fix_note = Some(note);
            finding.updated_at = Some(at);
            format!("You sent {id} back to be fixed")
        }
        _ => return Err(Refusal::bad_request("choice must be accept or fix")),
    };

    let finding = finding.clone();
    state.log_event(&ticket, "finding", summary, &finding.claim);
    Ok(finding)
}

pub fn add_follow_up(state: &mut State, body: &Fields) -> Result<()> {
    let sentence = body.text("sentence", 600);
    if sentence.is_empty() {
        return Err(Refusal::bad_request("sentence is required"));
    }
    state.follow_ups.push(FollowUp {
        id: short_id(),
        ticket: body.text("ticket", 40),
        sentence,
        anchor: Some(body.text("anchor", 300)),
        at: now(),
        ..FollowUp::default()
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;
    use crate::fields::body;

    fn found(state: &mut State) {
        let finding = json!({"ticket": "T-1", "id": "F1", "by": "row check", "severity": "major", "claim": "AC 3 has no test"});
        assert!(matches!(record(state, &body(finding)), Ok(Recorded::New(_))));
    }

    #[test]
    fn the_same_id_again_updates_the_finding_and_keeps_its_past() {
        let mut state = State::default();
        found(&mut state);
        let updated = record(&mut state, &body(json!({"ticket": "T-1", "id": "F1", "outcome": "fixed"})));
        assert!(matches!(updated, Ok(Recorded::Updated(_))));

        let [finding] = state.findings.as_slice() else { panic!("one finding, updated in place") };
        assert_eq!((finding.outcome, finding.severity, finding.claim.as_str()), (Outcome::Fixed, Severity::Major, "AC 3 has no test"));
        assert_eq!(finding.history[0].outcome, Outcome::Open);
    }

    #[test]
    fn a_verdict_without_an_id_is_a_whole_review() {
        let mut state = State::default();
        record(&mut state, &body(json!({"ticket": "T-1", "by": "spec review", "verdict": "BLOCK"}))).unwrap();
        assert_eq!(state.reviews[0].verdict, "BLOCK");
        assert!(state.findings.is_empty());
    }

    #[test]
    fn a_word_outside_the_list_is_refused_and_changes_nothing() {
        let mut state = State::default();
        found(&mut state);
        assert!(record(&mut state, &body(json!({"ticket": "T-1", "id": "F1", "outcome": "gone", "claim": "x"}))).is_err());
        assert_eq!(state.findings[0].claim, "AC 3 has no test");
    }

    #[test]
    fn accepting_a_finding_saves_it_as_a_follow_up() {
        let mut state = State::default();
        found(&mut state);
        rule(&mut state, &body(json!({"ticket": "T-1", "id": "F1", "choice": "accept", "note": "Next sprint."}))).unwrap();
        assert_eq!(state.findings[0].outcome, Outcome::Accepted);
        assert_eq!(state.follow_ups[0].sentence, "AC 3 has no test Next sprint.");
    }
}
