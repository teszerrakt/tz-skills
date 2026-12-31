//! The card behind a question: the same file the question-marker skill's card.ts draws. It is checked here too,
//! since a session can hand one over without that skill installed.

use indexmap::IndexMap;
use regex_lite::Regex;
use serde::Deserialize;
use serde_json::Value;

use crate::refusal::{Refusal, Result};
use crate::state::{Choice, Exhibit, Question, Source};

/// The user's question picker takes four, "Ask stakeholder" included.
const MAX_OPTIONS: usize = 4;

#[derive(Deserialize)]
struct Card {
    question: String,
    why: String,
    disagree: bool,
    #[serde(default)]
    sources: Vec<Source>,
    #[serde(default)]
    context: Vec<Exhibit>,
    options: Vec<CardOption>,
    #[serde(default)]
    owner: String,
    recommend: Recommend,
}

#[derive(Deserialize)]
struct CardOption {
    title: String,
    says: String,
    #[serde(default)]
    facts: IndexMap<String, String>,
    #[serde(flatten)]
    exhibit: Option<Exhibit>,
}

#[derive(Deserialize)]
struct Recommend {
    option: String,
    because: String,
}

impl Card {
    /// "A" is 0. "Ask stakeholder" comes after the last option.
    fn recommended(&self) -> Option<usize> {
        let count = self.options.len() + usize::from(!self.owner.is_empty());
        (0..count).zip('A'..).find(|(_, letter)| self.recommend.option == letter.to_string()).map(|(index, _)| index)
    }

    /// Each part that is missing, in the words of whoever has to add it.
    fn problems(&self) -> Vec<&'static str> {
        let count = self.options.len() + usize::from(!self.owner.is_empty());
        let shown = self.options.iter().filter(|option| option.exhibit.is_some()).count();
        let no_facts = self.options.iter().filter(|option| option.facts.is_empty()).count();
        let someone_else = ["someone", "somebody", "anyone", "else", "other"];
        let rules = [
            (self.question.trim().is_empty(), "question is empty"),
            (self.why.trim().is_empty(), "why is empty: what the question closes, and why it is open"),
            (self.disagree && self.sources.len() < 2, "things disagree, so sources has every one of them, two or more"),
            (self.sources.iter().any(|source| source.exhibit.is_none()), "a source shows nothing: a picture, or a short quote"),
            (self.sources.iter().any(|source| matches!(source.exhibit, Some(Exhibit::Html(_)))), "a source is html: show the thing itself"),
            (self.options.len() < 2 || count > MAX_OPTIONS, "give two to four options, \"Ask stakeholder\" counted among them"),
            (shown > 0 && shown < self.options.len(), "one option shows what it looks like, so all of them do"),
            (no_facts > 0 && no_facts < self.options.len(), "one option has facts, so all of them do"),
            (self.recommended().is_none(), "recommend.option is no option's letter"),
            (self.recommend.because.trim().is_empty(), "recommend.because is empty"),
            (
                self.owner.split_whitespace().any(|word| someone_else.contains(&word.to_lowercase().as_str())),
                "owner names a role, such as designer",
            ),
        ];
        rules.into_iter().filter_map(|(broken, reason)| broken.then_some(reason)).collect()
    }
}

/// A question with everything its card says. The caller adds who asks.
pub fn question(card: &Value) -> Result<Question> {
    let card: Card = serde_json::from_value(card.clone()).map_err(|error| Refusal::bad_request(format!("card: {error}")))?;
    let problems = card.problems();
    if !problems.is_empty() {
        return Err(Refusal::bad_request(format!("card: {}", problems.join("; "))));
    }
    let recommended = card.recommended().and_then(|index| i64::try_from(index).ok()).unwrap_or(-1);
    let choice =
        |option: CardOption| Choice { label: plain(&option.title), detail: option.says, facts: option.facts, exhibit: option.exhibit };
    Ok(Question {
        question: plain(&card.question),
        why: card.why,
        disagree: card.disagree,
        sources: card.sources,
        context: card.context,
        options: card.options.into_iter().map(choice).collect(),
        owner: card.owner,
        recommended,
        because: card.recommend.because,
        ..Question::default()
    })
}

/// A card's text as a toast or an answer line prints it: without `code`, **bold** and [link](url) marks.
pub fn plain(text: &str) -> String {
    let link = Regex::new(r"\[([^\]]+)\]\([^)]*\)").expect("the pattern is valid");
    link.replace_all(text, "$1").replace("**", "").replace('`', "")
}

#[cfg(test)]
pub mod tests {
    use serde_json::json;

    use super::*;

    /// A whole card, as a session writes it.
    pub fn whole() -> Value {
        json!({
            "n": 7,
            "question": "What does the `total` show?",
            "why": "Closes TK-12. A frame and the ticket disagree.",
            "disagree": true,
            "sources": [
                {"title": "Orders", "from": "https://example.com/1", "image": "/pictures/0a1b2c3d.png"},
                {"title": "Ticket", "from": "TK-12", "quote": "The total is hidden."}
            ],
            "options": [
                {"title": "Count the **visible** rows", "html": "<b>65</b>", "says": "It matches."},
                {"title": "Hide it", "html": "<i>none</i>", "says": "As the ticket says."}
            ],
            "owner": "designer",
            "recommend": {"option": "A", "because": "people filter for it"}
        })
    }

    #[test]
    fn the_example_sessions_are_given_is_a_card() {
        let told = include_str!("../../../references/question-card.md");
        let example = told.split("```json").nth(1).unwrap().split("```").next().unwrap();
        let card = example.lines().map(|line| line.trim_start_matches('>')).collect::<String>();
        assert!(question(&serde_json::from_str(&card).unwrap()).is_ok());
    }

    fn refused(part: &str, value: Value) -> String {
        let mut card = whole();
        card[part] = value;
        format!("{:?}", question(&card).unwrap_err())
    }

    #[test]
    fn a_whole_card_becomes_the_question_with_plain_labels() {
        let question = question(&whole()).unwrap();
        assert_eq!(question.question, "What does the total show?");
        assert_eq!(question.options[0].label, "Count the visible rows");
        assert_eq!(question.options[0].exhibit, Some(Exhibit::Html("<b>65</b>".to_owned())));
        assert_eq!((question.recommended, question.sources.len(), question.owner.as_str()), (0, 2, "designer"));
    }

    #[test]
    fn each_missing_part_is_named() {
        assert!(refused("why", json!("")).contains("why is empty"));
        assert!(refused("why", Value::Null).contains("card: "));
        assert!(refused("sources", json!([whole()["sources"][0]])).contains("every one of them"));
        assert!(refused("sources", json!([{"title": "a", "from": "b"}, whole()["sources"][0]])).contains("shows nothing"));
        assert!(refused("options", json!([whole()["options"][0], {"title": "b", "says": "c"}])).contains("all of them do"));
        assert!(refused("owner", json!("someone else")).contains("names a role"));
        assert!(refused("recommend", json!({"option": "D", "because": "x"})).contains("no option's letter"));
    }

    #[test]
    fn asking_the_owner_can_be_the_recommended_one() {
        let mut card = whole();
        card["recommend"]["option"] = json!("C");
        assert_eq!(question(&card).unwrap().recommended, 2);
    }

    #[test]
    fn the_saved_shape_is_the_cards_own() {
        let saved = serde_json::to_value(question(&whole()).unwrap()).unwrap();
        assert_eq!(saved["sources"], whole()["sources"]);
        assert_eq!(saved["options"][1], json!({"label": "Hide it", "detail": "As the ticket says.", "html": "<i>none</i>"}));
        let read: Question = serde_json::from_value(saved).unwrap();
        assert_eq!(read.sources.len(), 2);
    }
}
