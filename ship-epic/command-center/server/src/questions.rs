//! Questions a session asks, and the answers the user (or, under --afk, the orchestrator) gives.

use serde_json::{Value, json};

use crate::cards;
use crate::fields::{Fields, cut};
use crate::refusal::{Refusal, Result};
use crate::state::{Answer, AnsweredVia, Choice, DecidedBy, Decision, Passed, Question, State, StopReason, Worker};
use crate::store::short_id;
use crate::time::now;

const MAX_OPTIONS: usize = 6;
/// The ticket name the orchestrator asks under. It is no worker, so it gets no row in the Workers list.
pub const ORCHESTRATOR_TICKET: &str = "RUN";

pub fn ask(state: &mut State, body: &Fields) -> Result<Question> {
    let asked = body.value("card").map_or_else(|| short_form(body), cards::question)?;

    let ticket = Some(body.text("ticket", 40)).filter(|ticket| !ticket.is_empty()).unwrap_or_else(|| ORCHESTRATOR_TICKET.to_owned());
    let question = Question { id: short_id(), run: state.run_for(&ticket, body.text("run", 40)), ticket, asked_at: now(), ..asked };
    state.questions.push(question.clone());

    if question.ticket != ORCHESTRATOR_TICKET {
        let worker = state.workers.entry(question.ticket.clone()).or_insert_with(|| Worker::named(&question.ticket));
        worker.stopped = Some(StopReason::Question);
        worker.doing.clone_from(&question.question);
        worker.at.clone_from(&question.asked_at);
    }
    state.log_event(&question.ticket, "asked", "Asked you a question", &question.question);
    Ok(question)
}

/// A question given as flags, for one that needs no card.
fn short_form(body: &Fields) -> Result<Question> {
    let question = body.text("question", 2000);
    if question.is_empty() {
        return Err(Refusal::bad_request("question is required"));
    }
    Ok(Question {
        question,
        options: body.list("options").iter().take(MAX_OPTIONS).filter_map(choice).collect(),
        recommended: body.whole_number("recommended").unwrap_or(-1),
        because: body.text("because", 2000),
        example: body.text("example", 6000),
        ..Question::default()
    })
}

/// Each option arrives as "Label|what the user would see".
fn choice(option: &Value) -> Option<Choice> {
    let text = cut(option, 400);
    let (label, detail) = text.split_once('|').unwrap_or((&text, ""));
    let label = label.trim();
    (!label.is_empty()).then(|| Choice { label: label.to_owned(), detail: detail.trim().to_owned(), ..Choice::default() })
}

pub fn find<'a>(state: &'a State, id: &str) -> Result<&'a Question> {
    state.questions.iter().find(|question| question.id == id).ok_or_else(|| Refusal::not_found("no such question"))
}

/// Leaves the question open for the role that owns its answer. Its ticket goes on waiting, and the user picks once they know.
pub fn pass(state: &mut State, id: &str) -> Result<Question> {
    let question = find(state, id)?;
    if let Some(answer) = &question.answer {
        return Err(already_answered(answer));
    }
    if question.owner.is_empty() {
        return Err(Refusal::bad_request("this question names nobody else to ask"));
    }
    let passed = Passed { to: question.owner.clone(), at: now() };
    let question = Question { passed: Some(passed.clone()), ..question.clone() };
    if let Some(asked) = state.questions.iter_mut().find(|asked| asked.id == id) {
        asked.passed.clone_from(&question.passed);
    }
    if let Some(worker) = state.workers.get_mut(&question.ticket).filter(|worker| worker.stopped == Some(StopReason::Question)) {
        worker.at = passed.at;
    }
    state.log_event(&question.ticket, "passed", format!("You passed it on to the {}", passed.to), &question.question);
    Ok(question)
}

/// An answer from the page or the orchestrator's CLI.
pub fn answer_from_request(state: &mut State, id: &str, body: &Fields) -> Result<Answer> {
    if let Some(answer) = &find(state, id)?.answer {
        return Err(already_answered(answer));
    }
    // The orchestrator answers only under --afk, and the worker was told before the run to take it.
    let via = if body.text("as", 20) == "orchestrator" { AnsweredVia::Orchestrator } else { AnsweredVia::Screen };
    answer(state, id, body.text("choice", 400), body.text("note", 2000), via)
}

fn already_answered(answer: &Answer) -> Refusal {
    Refusal::new(axum::http::StatusCode::CONFLICT, "already answered").with("answer", json!(answer))
}

pub fn answer(state: &mut State, id: &str, choice: String, note: String, via: AnsweredVia) -> Result<Answer> {
    if choice.is_empty() && note.is_empty() {
        return Err(Refusal::bad_request("pick an option or type an answer"));
    }
    let question = find(state, id)?.clone();
    if let Some(answer) = &question.answer {
        return Err(already_answered(answer));
    }

    let by_orchestrator = via == AnsweredVia::Orchestrator;
    // Numbered per run, so the morning can say "D3: No" about one of them.
    let dn = by_orchestrator.then(|| {
        let earlier = state.decisions.iter().filter(|decision| decision.dn.is_some() && decision.run == question.run).count();
        format!("D{}", earlier + 1)
    });
    let answer = Answer { choice, note, via, at: now(), dn };
    let choice = if answer.choice.is_empty() { &answer.note } else { &answer.choice };

    let summary = match &answer.dn {
        Some(number) => format!("{number} decided while you were away: {choice}"),
        None => format!("You decided: {choice}"),
    };
    state.decisions.push(Decision {
        id: question.id.clone(),
        ticket: question.ticket.clone(),
        run: question.run,
        question: question.question.clone(),
        options: question.options.into_iter().map(|option| option.label).collect(),
        choice: choice.clone(),
        note: if answer.choice.is_empty() { String::new() } else { answer.note.clone() },
        because: question.because,
        at: answer.at.clone(),
        by: if by_orchestrator { DecidedBy::Orchestrator } else { DecidedBy::You },
        dn: answer.dn.clone(),
        ..Decision::default()
    });

    if let Some(worker) = state.workers.get_mut(&question.ticket).filter(|worker| worker.stopped == Some(StopReason::Question)) {
        worker.stopped = None;
        worker.doing = String::from(if by_orchestrator { "Got the orchestrator answer" } else { "Got your answer" });
        worker.at.clone_from(&answer.at);
    }
    if let Some(asked) = state.questions.iter_mut().find(|asked| asked.id == id) {
        asked.answer = Some(answer.clone());
    }
    state.log_event(&question.ticket, "decided", summary, question.question);
    Ok(answer)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fields::body;

    fn asked(state: &mut State) -> Question {
        let options = json!(["No|reads 82.850.000", " Yes | reads a|b ", " |no label"]);
        ask(state, &body(json!({"ticket": "T-1", "question": "Decimals?", "options": options, "recommended": 1}))).unwrap()
    }

    #[test]
    fn an_option_is_a_label_and_what_the_user_would_see() {
        let question = asked(&mut State::default());
        let options: Vec<_> = question.options.iter().map(|o| (o.label.as_str(), o.detail.as_str())).collect();
        assert_eq!(options, [("No", "reads 82.850.000"), ("Yes", "reads a|b")]);
    }

    #[test]
    fn asking_stops_the_worker_and_the_answer_frees_it() {
        let mut state = State::default();
        let question = asked(&mut state);
        assert_eq!(state.workers["T-1"].stopped, Some(StopReason::Question));

        answer_from_request(&mut state, &question.id, &body(json!({"choice": "Yes", "note": "on mobile"}))).unwrap();
        assert_eq!(state.workers["T-1"].stopped, None);
        assert_eq!(state.workers["T-1"].doing, "Got your answer");
        assert_eq!((state.decisions[0].choice.as_str(), state.decisions[0].note.as_str()), ("Yes", "on mobile"));
    }

    #[test]
    fn a_question_passed_on_stays_open_and_can_still_be_answered() {
        let mut state = State::default();
        let card = json!({"ticket": "T-1", "card": crate::cards::tests::whole()});
        let question = ask(&mut state, &body(card)).unwrap();
        assert_eq!(pass(&mut state, &question.id).unwrap().passed.unwrap().to, "designer");
        assert_eq!((state.open_questions().count(), state.questions_for_user().count()), (1, 0));
        assert_eq!(state.workers["T-1"].stopped, Some(StopReason::Question));

        answer_from_request(&mut state, &question.id, &body(json!({"choice": "Hide it"}))).unwrap();
        assert_eq!(state.workers["T-1"].stopped, None);
        assert!(pass(&mut state, &question.id).is_err());
    }

    #[test]
    fn a_question_that_names_nobody_else_cannot_be_passed_on() {
        let mut state = State::default();
        let question = asked(&mut state);
        assert!(pass(&mut state, &question.id).is_err());
    }

    #[test]
    fn typed_words_alone_become_the_choice() {
        let mut state = State::default();
        let question = asked(&mut state);
        answer_from_request(&mut state, &question.id, &body(json!({"note": "neither"}))).unwrap();
        assert_eq!((state.decisions[0].choice.as_str(), state.decisions[0].note.as_str()), ("neither", ""));
    }

    #[test]
    fn a_second_answer_is_refused() {
        let mut state = State::default();
        let question = asked(&mut state);
        answer_from_request(&mut state, &question.id, &body(json!({"choice": "Yes"}))).unwrap();
        assert!(answer_from_request(&mut state, &question.id, &body(json!({"choice": "No"}))).is_err());
        assert_eq!(state.decisions.len(), 1);
    }

    #[test]
    fn the_orchestrators_answers_are_numbered_within_their_run() {
        let mut state = State::default();
        let numbers: Vec<_> = ["one", "one", "two"]
            .into_iter()
            .map(|run| {
                let question = ask(&mut state, &body(json!({"question": "Go?", "run": run}))).unwrap();
                answer_from_request(&mut state, &question.id, &body(json!({"choice": "Yes", "as": "orchestrator"}))).unwrap().dn.unwrap()
            })
            .collect();
        assert_eq!(numbers, ["D1", "D2", "D1"]);
    }

    #[test]
    fn the_orchestrators_own_question_makes_no_worker() {
        let mut state = State::default();
        ask(&mut state, &body(json!({"question": "Merge now?"}))).unwrap();
        assert!(state.workers.is_empty());
    }
}
