//! The toast queue. One toast at a time, since they share one corner of the screen:
//! event toasts first, in order, then the oldest open question that is not snoozed.

use std::collections::{HashMap, VecDeque};
use std::path::PathBuf;
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;

use tokio::sync::watch;
use tokio::time::Instant;

use crate::cards::plain;
use crate::desktop::open_url::open_url;
use crate::desktop::toast::{Answered, Backend, EventToast, QuestionToast, Toast};
use crate::questions::{self, ORCHESTRATOR_TICKET};
use crate::state::{AnsweredVia, Choice, Question, State};
use crate::store::Store;
use crate::time::clock;

/// How long a question stays off the screen after its toast closes unanswered.
const SNOOZE_CLOSED: Duration = Duration::from_mins(5);
const SNOOZE_TIMEOUT: Duration = Duration::from_mins(1);

/// Event toasts waiting for their turn, added by the status route.
#[derive(Default)]
pub struct Events(Mutex<VecDeque<Toast>>);

impl Events {
    pub fn push(&self, toast: Toast) {
        self.0.lock().unwrap_or_else(PoisonError::into_inner).push_back(toast);
    }

    fn next(&self) -> Option<Toast> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner).pop_front()
    }

    fn clear(&self) {
        self.0.lock().unwrap_or_else(PoisonError::into_inner).clear();
    }
}

pub struct Queue {
    pub store: Arc<Store>,
    pub events: Arc<Events>,
    pub backend: Backend,
    pub data_dir: PathBuf,
    /// Where "open" sends the user.
    pub origin: String,
}

impl Queue {
    /// Shows toasts for as long as the server runs. Every save wakes it, so it needs no polling.
    pub async fn run(self) {
        let mut changes = self.store.subscribe();
        let mut snoozed: HashMap<String, Instant> = HashMap::new();
        loop {
            changes.mark_unchanged();
            if !self.store.read().toasts {
                // Toasts are switched off for this run: what happened meanwhile is on the page.
                self.events.clear();
            } else if let Some(toast) = self.events.next() {
                self.show_event(&toast).await;
                continue;
            }

            let next = next_question(&self.store.read(), &snoozed);
            if let Some((question, toast)) = next {
                if let Some(snooze) = self.show_question(&question, toast).await {
                    snoozed.insert(question.id, Instant::now() + snooze);
                }
                continue;
            }

            let wake = snoozed.values().filter(|until| **until > Instant::now()).min().copied();
            tokio::select! {
                saved = changes.changed() => if saved.is_err() { return },
                () = tokio::time::sleep_until(wake.unwrap_or_else(Instant::now)), if wake.is_some() => {}
            }
        }
    }

    async fn show_event(&self, toast: &Toast) {
        let (Toast::Stop(event) | Toast::Good(event)) = toast else { return };
        if self.show(toast, |state| !state.toasts).await == Answered::Open {
            open_url(&format!("{}/#t-{}", self.origin, event.tag));
        }
    }

    /// Returns how long to leave the question alone when it was not answered.
    async fn show_question(&self, question: &Question, toast: Toast) -> Option<Duration> {
        let settled = |state: &State| !state.toasts || state.questions_for_user().all(|open| open.id != question.id);
        match self.show(&toast, settled).await {
            Answered::Choice { choice, note } => {
                // Refused when the page answered it in the same moment, which settles it as well.
                self.store.change(|state| questions::answer(state, &question.id, choice, note, AnsweredVia::Toast)).ok();
                None
            }
            Answered::Open => {
                open_url(&format!("{}/#{}", self.origin, question.id));
                Some(SNOOZE_CLOSED)
            }
            Answered::Later => Some(SNOOZE_CLOSED),
            Answered::Timeout => Some(SNOOZE_TIMEOUT),
        }
    }

    /// Puts one toast up and waits for its answer. It comes down by itself once the state says it is settled.
    async fn show(&self, toast: &Toast, settled: impl Fn(&State) -> bool) -> Answered {
        let theme = self.store.read().theme;
        match self.backend.show(toast, theme, &self.data_dir) {
            Ok(shown) => shown.answer(until(&self.store, self.store.subscribe(), settled)).await,
            Err(error) => {
                eprintln!("could not show a toast: {error:#}");
                Answered::Timeout
            }
        }
    }
}

async fn until(store: &Store, mut changes: watch::Receiver<Arc<str>>, settled: impl Fn(&State) -> bool) {
    while !settled(&store.read()) {
        if changes.changed().await.is_err() {
            return std::future::pending().await;
        }
    }
}

fn next_question(state: &State, snoozed: &HashMap<String, Instant>) -> Option<(Question, Toast)> {
    if !state.toasts {
        return None;
    }
    let now = Instant::now();
    let question = state.questions_for_user().find(|question| snoozed.get(&question.id).is_none_or(|until| *until <= now))?;
    let tag = if question.ticket == ORCHESTRATOR_TICKET { "Orchestrator" } else { &question.ticket }.to_owned();
    let waiting = "waiting for you".to_owned();
    let (time, title) = (clock(&question.asked_at), question.question.clone());
    if !question.sources.is_empty() {
        // The sources do not fit on a toast, and picking without them is guessing.
        let (body, action) = (plain(&question.why), "Open the card".to_owned());
        return Some((question.clone(), Toast::Look(EventToast { tag, state: waiting, time, title, body, action })));
    }
    let option = |option: &Choice| Choice { label: option.label.clone(), detail: plain(&option.detail), ..Choice::default() };
    let toast = QuestionToast {
        tag,
        state: waiting,
        time,
        title,
        options: question.options.iter().map(option).collect(),
        recommended: question.recommended,
        because: plain(&question.because),
        more: state.questions_for_user().count() - 1,
    };
    Some((question.clone(), Toast::Question(toast)))
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;
    use crate::fields::body;

    fn asked() -> State {
        let mut state = State::default();
        for (ticket, text) in [("T-1", "First?"), ("", "Second?")] {
            questions::ask(&mut state, &body(json!({"ticket": ticket, "question": text}))).unwrap();
        }
        state
    }

    fn title(next: Option<(Question, Toast)>) -> Option<(String, String, usize)> {
        let (_, Toast::Question(toast)) = next? else { return None };
        Some((toast.tag, toast.title, toast.more))
    }

    #[test]
    fn the_oldest_open_question_comes_first_and_a_snoozed_one_steps_aside() {
        let state = asked();
        let mut snoozed = HashMap::new();
        assert_eq!(title(next_question(&state, &snoozed)), Some(("T-1".to_owned(), "First?".to_owned(), 1)));

        snoozed.insert(state.questions[0].id.clone(), Instant::now() + SNOOZE_CLOSED);
        assert_eq!(title(next_question(&state, &snoozed)), Some(("Orchestrator".to_owned(), "Second?".to_owned(), 1)));
    }

    #[test]
    fn a_question_with_sources_opens_the_card_and_one_passed_on_stays_down() {
        let mut state = State::default();
        let card = json!({"ticket": "T-1", "card": crate::cards::tests::whole()});
        let id = questions::ask(&mut state, &body(card)).unwrap().id;
        let (_, toast) = next_question(&state, &HashMap::new()).unwrap();
        assert!(matches!(toast, Toast::Look(EventToast { action, .. }) if action == "Open the card"));

        questions::pass(&mut state, &id).unwrap();
        assert!(next_question(&state, &HashMap::new()).is_none());
    }

    #[test]
    fn nothing_pops_up_while_toasts_are_off() {
        let state = State { toasts: false, ..asked() };
        assert!(next_question(&state, &HashMap::new()).is_none());
    }
}
