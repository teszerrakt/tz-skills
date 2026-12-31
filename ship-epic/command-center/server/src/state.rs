//! The command center's state, as saved to state.json and sent to the page.
//! Field names are the wire format: the page and older state files read them as they are.

use indexmap::IndexMap;
use serde::{Deserialize, Deserializer, Serialize};
use strum::{Display, EnumString, IntoStaticStr, VariantNames};

/// What a run ships. One run is live; the others are archived.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Run {
    pub id: String,
    pub title: String,
    pub summary: String,
    pub repo: String,
    pub afk: bool,
    pub target: String,
    #[serde(rename = "where")]
    pub place: String,
    pub github: String,
    pub started_at: String,
    pub tickets: Vec<RunTicket>,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct RunTicket {
    pub ticket: String,
    pub title: String,
    pub group: u32,
    /// The ticket whose PR has to merge first, or empty.
    pub after: String,
    pub url: String,
}

/// What a card shows: a screen, words from somewhere, or a small mock.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Exhibit {
    /// Its address on this server.
    Image(String),
    Quote(String),
    Code(String),
    Diff(String),
    Json(serde_json::Value),
    /// Rows, the first one the header.
    Table(Vec<Vec<String>>),
    Html(String),
}

/// One of the things a question turns on, such as a frame or a line of the ticket.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Source {
    pub title: String,
    /// Its link, or where it is in the code.
    pub from: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub note: String,
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub wide: bool,
    #[serde(flatten)]
    pub exhibit: Option<Exhibit>,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct Choice {
    pub label: String,
    pub detail: String,
    /// Its row in a tradeoff table, by column.
    #[serde(skip_serializing_if = "IndexMap::is_empty")]
    pub facts: IndexMap<String, String>,
    #[serde(flatten)]
    pub exhibit: Option<Exhibit>,
}

/// Who the user passed a question on to, and when. The question stays open.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Passed {
    pub to: String,
    pub at: String,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AnsweredVia {
    Toast,
    Screen,
    Orchestrator,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Answer {
    pub choice: String,
    pub note: String,
    pub via: AnsweredVia,
    pub at: String,
    /// The decision number, D<n>, when the orchestrator answered under --afk.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub dn: Option<String>,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Question {
    pub id: String,
    pub ticket: String,
    pub run: String,
    pub question: String,
    /// What it closes, and why it is open.
    pub why: String,
    /// Whether the sources say different things.
    pub disagree: bool,
    pub sources: Vec<Source>,
    pub context: Vec<Exhibit>,
    pub options: Vec<Choice>,
    /// The role that owns the answer when it is not the user, or empty.
    pub owner: String,
    pub passed: Option<Passed>,
    /// Index into options, one past the last for asking the owner, or -1 for none.
    pub recommended: i64,
    pub because: String,
    pub example: String,
    pub asked_at: String,
    pub answer: Option<Answer>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Display, EnumString, IntoStaticStr, VariantNames)]
#[serde(rename_all = "kebab-case")]
#[strum(serialize_all = "kebab-case")]
pub enum StopReason {
    Question,
    WaitingSlot,
    UsageLimit,
    BlockedByTicket,
    GateFailed,
    Review,
    HeldDraft,
    Done,
    Merged,
}

/// The session shipping one ticket.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Worker {
    pub ticket: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub run: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub step: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub doing: String,
    #[serde(skip_serializing_if = "Option::is_none", deserialize_with = "blank_as_none")]
    pub stopped: Option<StopReason>,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub pr: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub model: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub effort: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub started_at: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub at: String,
}

impl Worker {
    pub fn named(ticket: &str) -> Self {
        Self { ticket: ticket.to_owned(), ..Self::default() }
    }

    /// Whether nobody is left to read a changed answer.
    pub fn is_finished(&self) -> bool {
        matches!(self.stopped, Some(StopReason::Done | StopReason::Merged))
    }
}

/// A running worker's `stopped` is an empty string in files the first version wrote.
fn blank_as_none<'de, D: Deserializer<'de>>(input: D) -> Result<Option<StopReason>, D::Error> {
    let word = Option::<String>::deserialize(input)?.unwrap_or_default();
    if word.is_empty() { Ok(None) } else { word.parse().map(Some).map_err(serde::de::Error::custom) }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DecidedBy {
    Orchestrator,
    #[default]
    You,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Delivery {
    Sent,
    Read,
    FollowUp,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct PastChoice {
    pub choice: String,
    pub note: String,
    pub at: String,
}

/// An answered question.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Decision {
    pub id: String,
    pub ticket: String,
    pub run: String,
    pub question: String,
    pub options: Vec<String>,
    pub choice: String,
    pub note: String,
    pub because: String,
    pub at: String,
    pub history: Vec<PastChoice>,
    pub by: DecidedBy,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dn: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub revised_at: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub delivery: Option<Delivery>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub read_at: Option<String>,
}

/// A changed answer waiting for its worker's next status call.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Revision {
    pub decision: String,
    pub question: String,
    pub was: String,
    pub choice: String,
    pub note: String,
    pub at: String,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct FollowUp {
    pub id: String,
    pub ticket: String,
    pub sentence: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub anchor: Option<String>,
    pub at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub from_finding: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub from_decision: Option<String>,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct TicketEvent {
    pub at: String,
    pub kind: String,
    pub text: String,
    pub detail: String,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Display, EnumString, VariantNames)]
#[serde(rename_all = "lowercase")]
#[strum(serialize_all = "lowercase")]
pub enum Severity {
    Blocker,
    Major,
    Minor,
    #[default]
    Note,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Display, EnumString, VariantNames)]
#[serde(rename_all = "lowercase")]
#[strum(serialize_all = "lowercase")]
pub enum Outcome {
    #[default]
    Open,
    Fixed,
    Refused,
    Withdrawn,
    Held,
    Accepted,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct PastOutcome {
    pub outcome: Outcome,
    pub at: String,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Finding {
    pub ticket: String,
    pub run: String,
    pub id: String,
    pub by: String,
    pub severity: Severity,
    pub claim: String,
    pub anchor: String,
    pub outcome: Outcome,
    pub at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub updated_at: Option<String>,
    pub history: Vec<PastOutcome>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub verdict: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ruling: Option<String>,
    /// When the user sent it back to be fixed.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fix_asked: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fix_note: Option<String>,
}

/// One whole review's result, such as BLOCK or `PASS_WITH_NOTES`.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Review {
    pub ticket: String,
    pub run: String,
    pub by: String,
    pub verdict: String,
    pub at: String,
}

/// A PR review thread, in a finding's shape.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct ReviewItem {
    pub id: String,
    pub by: String,
    pub author: String,
    pub url: String,
    pub severity: Severity,
    pub claim: String,
    pub anchor: String,
    pub outcome: Outcome,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ReviewBot {
    Reviewed,
    Limited,
    Skipped,
    #[default]
    Waiting,
    None,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Display)]
#[serde(rename_all = "lowercase")]
#[strum(serialize_all = "lowercase")]
pub enum Ci {
    #[default]
    None,
    Failing,
    Running,
    Green,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct Checks {
    pub ci: Ci,
    pub failing: Vec<String>,
    #[serde(rename = "rabbit")]
    pub bot: ReviewBot,
    /// How many review threads are still open.
    pub threads: usize,
    pub items: Vec<ReviewItem>,
    /// None while GitHub is still working it out.
    pub conflict: Option<bool>,
    pub head: String,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum PrState {
    #[default]
    Open,
    Merged,
    Closed,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PullRequest {
    pub number: u64,
    pub title: String,
    pub url: String,
    pub state: PrState,
    pub draft: bool,
    pub merged_at: String,
    pub branch: String,
    /// Read for an open PR only, and None when GitHub could not be read.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub checks: Option<Checks>,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Session {
    pub id: String,
    pub session_id: String,
    pub name: String,
    pub status: String,
    pub cwd: String,
    pub profile: String,
}

/// The appearance of the page and of the toasts. System follows the desktop's own.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, EnumString, VariantNames)]
#[serde(rename_all = "lowercase")]
#[strum(serialize_all = "lowercase")]
pub enum Theme {
    #[default]
    System,
    Light,
    Dark,
}

/// A saved word that a later version wrote must not keep this one from starting.
fn theme_or_system<'de, D: Deserializer<'de>>(input: D) -> Result<Theme, D::Error> {
    let saved = serde_json::Value::deserialize(input)?;
    Ok(saved.as_str().and_then(|word| word.parse().ok()).unwrap_or_default())
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct State {
    pub run: Option<Run>,
    pub questions: Vec<Question>,
    pub workers: IndexMap<String, Worker>,
    pub decisions: Vec<Decision>,
    pub follow_ups: Vec<FollowUp>,
    pub events: IndexMap<String, Vec<TicketEvent>>,
    pub outbox: IndexMap<String, Vec<Revision>>,
    pub prs: IndexMap<String, PullRequest>,
    pub findings: Vec<Finding>,
    pub reviews: Vec<Review>,
    pub sessions: IndexMap<String, Session>,
    pub toasts: bool,
    #[serde(deserialize_with = "theme_or_system")]
    pub theme: Theme,
    pub profiles: Vec<String>,
}

impl Default for State {
    fn default() -> Self {
        Self {
            run: None,
            questions: Vec::new(),
            workers: IndexMap::new(),
            decisions: Vec::new(),
            follow_ups: Vec::new(),
            events: IndexMap::new(),
            outbox: IndexMap::new(),
            prs: IndexMap::new(),
            findings: Vec::new(),
            reviews: Vec::new(),
            sessions: IndexMap::new(),
            toasts: true,
            theme: Theme::System,
            profiles: Vec::new(),
        }
    }
}

const EVENTS_KEPT_PER_TICKET: usize = 200;

impl State {
    pub fn log_event(&mut self, ticket: &str, kind: &str, text: impl Into<String>, detail: impl Into<String>) {
        let events = self.events.entry(ticket.to_owned()).or_default();
        events.push(TicketEvent { at: crate::time::now(), kind: kind.to_owned(), text: text.into(), detail: detail.into() });
        let extra = events.len().saturating_sub(EVENTS_KEPT_PER_TICKET);
        events.drain(..extra);
    }

    /// The run a new item belongs to: the one it names, else its worker's, else the live run.
    pub fn run_for(&self, ticket: &str, named: String) -> String {
        if !named.is_empty() {
            return named;
        }
        match self.workers.get(ticket) {
            Some(worker) if !worker.run.is_empty() => worker.run.clone(),
            _ => self.run.as_ref().map_or_default(|run| run.id.clone()),
        }
    }

    pub fn open_questions(&self) -> impl Iterator<Item = &Question> {
        self.questions.iter().filter(|question| question.answer.is_none())
    }

    /// The open questions the user has not passed on.
    pub fn questions_for_user(&self) -> impl Iterator<Item = &Question> {
        self.open_questions().filter(|question| question.passed.is_none())
    }

    /// The ticket whose PR has to merge before this one's, if the run names one.
    pub fn ahead_of(&self, ticket: &str) -> Option<&str> {
        let planned = self.run.as_ref()?.tickets.iter().find(|t| t.ticket == ticket)?;
        (!planned.after.is_empty()).then_some(planned.after.as_str())
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[test]
    fn a_saved_theme_is_read_back_and_anything_else_reads_as_system() {
        let read = |saved| serde_json::from_value::<State>(saved).unwrap().theme;
        assert_eq!(read(json!({"theme": "dark"})), Theme::Dark);
        for saved in [json!({}), json!({"theme": "sepia"}), json!({"theme": null}), json!({"theme": 5})] {
            assert_eq!(read(saved), Theme::System);
        }
    }
}
