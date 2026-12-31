//! The commands sessions and the orchestrator run. Each calls the server, starting it when nothing answers yet.

use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::process::Command;
use std::time::Duration;
use std::{env, fs, thread};

use anyhow::{Context, Result, anyhow, bail};
use serde::de::DeserializeOwned;
use serde_json::{Value, json};

use crate::attention::Item;
use crate::config::Config;
use crate::desktop::open_url::open_url;
use crate::desktop::process::launch_detached;
use crate::pictures;
use crate::state::{Answer, AnsweredVia, Decision, Exhibit, Question, Revision, State};

pub const COMMANDS: [&str; 11] =
    ["ask", "status", "run", "followup", "watch", "questions", "answer", "revise", "finding", "profiles", "open"];

const START_ATTEMPTS: u32 = 20;
const START_PAUSE: Duration = Duration::from_millis(250);
const RETRY_PAUSE: Duration = Duration::from_secs(2);

/// Every --name value pair. --option may repeat, so its values are kept apart, in order.
#[derive(Debug, Default)]
struct Flags {
    named: HashMap<String, String>,
    options: Vec<String>,
}

impl Flags {
    fn parse(arguments: &[String]) -> Self {
        let mut flags = Self::default();
        for pair in arguments.chunks(2) {
            let [name, value] = pair else { continue };
            match name.strip_prefix("--").unwrap_or(name) {
                "option" => flags.options.push(value.clone()),
                name => {
                    flags.named.insert(name.to_owned(), value.clone());
                }
            }
        }
        flags
    }

    fn get(&self, name: &str) -> Option<&str> {
        self.named.get(name).map(String::as_str)
    }

    fn required(&self, name: &str) -> Result<&str> {
        self.get(name).filter(|value| !value.is_empty()).with_context(|| format!("--{name} is required"))
    }
}

struct Client {
    config: Config,
    http: ureq::Agent,
}

pub fn run(command: &str, arguments: &[String], config: Config) -> Result<()> {
    // Never through a proxy: the server is on this machine.
    let http = ureq::Agent::config_builder().http_status_as_error(false).proxy(None).build().into();
    let client = Client { config, http };
    client.ensure_server()?;

    let flags = Flags::parse(arguments);
    match command {
        "ask" => client.ask(&flags),
        "status" => client.status(&flags),
        "run" => client.start_run(&flags),
        "followup" => client.post_flags("/api/followups", &flags),
        "watch" => client.watch(&flags),
        "questions" => client.questions(),
        "answer" => client.answer(&flags),
        "revise" => client.revise(&flags),
        "finding" => client.post_flags("/api/findings", &flags),
        "profiles" => client.profiles(&flags),
        "open" => {
            open_url(&client.config.origin());
            println!("{}", client.config.origin());
            Ok(())
        }
        other => bail!("no command {other}"),
    }
}

impl Client {
    fn url(&self, path: &str) -> String {
        format!("{}{path}", self.config.origin())
    }

    fn server_is_up(&self) -> bool {
        self.http.get(self.url("/api/state")).call().is_ok_and(|response| response.status().is_success())
    }

    /// The first command that needs the server starts it.
    fn ensure_server(&self) -> Result<()> {
        if self.server_is_up() {
            return Ok(());
        }
        launch_detached(Command::new(env::current_exe()?).arg("serve")).context("could not start the command center")?;
        for _ in 0..START_ATTEMPTS {
            thread::sleep(START_PAUSE);
            if self.server_is_up() {
                return Ok(());
            }
        }
        bail!("command center did not start on {}", self.config.origin())
    }

    fn get<T: DeserializeOwned>(&self, path: &str) -> Result<T> {
        read(self.http.get(self.url(path)).call()?)
    }

    fn post<T: DeserializeOwned>(&self, path: &str, body: &Value) -> Result<T> {
        read(self.http.post(self.url(path)).send_json(body)?)
    }

    fn post_flags(&self, path: &str, flags: &Flags) -> Result<()> {
        self.post::<Value>(path, &json!(flags.named))?;
        println!("ok");
        Ok(())
    }

    fn ask(&self, flags: &Flags) -> Result<()> {
        let card = flags.get("card").map(|file| self.card(Path::new(file))).transpose()?;
        let body = json!({
            "ticket": flags.get("ticket"),
            "run": flags.get("run"),
            "card": card,
            "question": flags.get("question"),
            "options": flags.options,
            "recommended": flags.get("recommended").and_then(|index| index.parse::<i64>().ok()).unwrap_or(-1),
            "because": flags.get("because"),
            "example": flags.get("example"),
        });
        let asked: Value = self.post("/api/questions", &body)?;
        let id = asked["id"].as_str().context("the server gave no question id")?;
        eprintln!("asked {id}, waiting at {}", self.url(&format!("/#{id}")));

        let answer = self.wait_for_answer(id)?;
        if !answer.choice.is_empty() {
            println!("choice: {}", answer.choice);
        }
        if !answer.note.is_empty() {
            println!("text: {}", answer.note);
        }
        if answer.via == AnsweredVia::Orchestrator {
            println!("by: orchestrator\ndecision: {}", answer.dn.unwrap_or_default());
        }
        Ok(())
    }

    /// The card in this file, its pictures copied to where the server shows them.
    fn card(&self, file: &Path) -> Result<Value> {
        let text = fs::read_to_string(file).with_context(|| format!("could not read {}", file.display()))?;
        let mut card: Value = serde_json::from_str(&text).with_context(|| format!("{} is not JSON", file.display()))?;
        if card.is_array() {
            bail!("{} holds a list: ask one question per call", file.display());
        }
        pictures::keep(&mut card, file.parent().unwrap_or(Path::new("")), &self.config.pictures_dir())?;
        Ok(card)
    }

    /// Asks again until answered: each request waits 25 s, and the server may restart in between.
    fn wait_for_answer(&self, id: &str) -> Result<Answer> {
        loop {
            let reply = self.ensure_server().and_then(|()| self.get::<Value>(&format!("/api/questions/{id}/wait")));
            match reply {
                Ok(reply) if reply["pending"] == true => {}
                Ok(reply) => return Ok(serde_json::from_value(reply)?),
                Err(error) if error.to_string() == "no such question" => return Err(error),
                Err(_) => thread::sleep(RETRY_PAUSE),
            }
        }
    }

    fn status(&self, flags: &Flags) -> Result<()> {
        let reply: Value = self.post("/api/status", &json!(flags.named))?;
        println!("ok");
        let revisions: Vec<Revision> = serde_json::from_value(reply["revisions"].clone())?;
        for Revision { question, was, choice, note, .. } in revisions {
            let note = if note.is_empty() { String::new() } else { format!(". Note: {note}") };
            println!("revised: \"{question}\" was \"{was}\", now \"{choice}\"{note}");
        }
        Ok(())
    }

    fn start_run(&self, flags: &Flags) -> Result<()> {
        let file = flags.required("file")?;
        let run = fs::read_to_string(file).with_context(|| format!("could not read {file}"))?;
        self.post::<Value>("/api/run", &serde_json::from_str(&run).with_context(|| format!("{file} is not JSON"))?)?;
        println!("ok");
        Ok(())
    }

    /// Runs until killed, printing each thing to act on once. Meant for a background monitor.
    fn watch(&self, flags: &Flags) -> Result<()> {
        let every = flags.get("every").map_or(Ok(30.0), str::parse::<f64>).context("--every takes a number of seconds")?;
        let mut printed = HashSet::new();
        loop {
            // On an error the server is starting again, and the next pass reads it.
            let items = self.ensure_server().and_then(|()| self.get::<Vec<Item>>("/api/attention")).unwrap_or_default();
            for item in items {
                if printed.insert(item.key) {
                    println!("{}", item.line);
                }
            }
            thread::sleep(Duration::try_from_secs_f64(every)?);
        }
    }

    fn questions(&self) -> Result<()> {
        let state: State = self.get("/api/state")?;
        for question in state.open_questions() {
            self.print_question(question);
        }
        Ok(())
    }

    fn print_question(&self, question: &Question) {
        println!("{} {}: {}", question.id, question.ticket, question.question);
        if !question.why.is_empty() {
            println!("  why: {}", question.why);
        }
        for source in &question.sources {
            let shown = source.exhibit.as_ref().map_or_default(|exhibit| self.in_words(exhibit));
            let note = if source.note.is_empty() { String::new() } else { format!(" ({})", source.note) };
            println!("  source: {}, {}: {shown}{note}", source.title, source.from);
        }
        for (index, option) in (0..).zip(&question.options) {
            let marker = if index == question.recommended { '*' } else { '-' };
            let detail = if option.detail.is_empty() { String::new() } else { format!(" | {}", option.detail) };
            println!("  {marker} {}{detail}", option.label);
        }
        if !question.because.is_empty() {
            println!("  because: {}", question.because);
        }
        match &question.passed {
            Some(passed) => println!("  passed on: waiting for the {}", passed.to),
            None if question.owner.is_empty() => {}
            None => println!("  owner: the {}", question.owner),
        }
    }

    /// What a source shows, for a reader with no screen: a picture is the path of its file.
    fn in_words(&self, exhibit: &Exhibit) -> String {
        match exhibit {
            Exhibit::Image(address) => {
                let name = address.rsplit('/').next().unwrap_or_default();
                self.config.pictures_dir().join(name).display().to_string()
            }
            Exhibit::Quote(text) | Exhibit::Code(text) | Exhibit::Diff(text) | Exhibit::Html(text) => text.clone(),
            Exhibit::Json(value) => value.to_string(),
            Exhibit::Table(rows) => rows.iter().map(|row| row.join(" | ")).collect::<Vec<_>>().join(" / "),
        }
    }

    fn answer(&self, flags: &Flags) -> Result<()> {
        if flags.get("as") != Some("orchestrator") {
            bail!("answer is for the orchestrator alone: pass --as orchestrator. The user answers on the page.");
        }
        let id = flags.required("id")?;
        let body = json!({"choice": flags.get("choice"), "note": flags.get("note"), "as": "orchestrator"});
        let answer: Answer = self.post(&format!("/api/questions/{id}/answer"), &body)?;
        println!("ok {}", if answer.choice.is_empty() { answer.note } else { answer.choice });
        Ok(())
    }

    fn revise(&self, flags: &Flags) -> Result<()> {
        let state: State = self.get("/api/state")?;
        let name = flags.required("decision")?;
        let decision = find_decision(&state.decisions, name, flags.get("run")).ok_or_else(|| anyhow!("no decision {name}"))?;
        let body = json!({"choice": flags.get("choice"), "note": flags.get("note")});
        self.post::<Value>(&format!("/api/decisions/{}/revise", decision.id), &body)?;
        println!("ok {} is now {}", decision.dn.as_ref().unwrap_or(&decision.id), flags.get("choice").unwrap_or_default());
        Ok(())
    }

    fn profiles(&self, flags: &Flags) -> Result<()> {
        if let Some(folders) = flags.get("set") {
            self.post::<Value>("/api/settings", &json!({"profiles": folders.split(',').collect::<Vec<_>>()}))?;
        }
        let state: State = self.get("/api/state")?;
        if state.profiles.is_empty() {
            println!("none set: sessions are read from the profile the server started under");
        } else {
            println!("{}", state.profiles.join("\n"));
        }
        Ok(())
    }
}

/// The reply's body, or the server's own error message.
fn read<T: DeserializeOwned>(mut response: ureq::http::Response<ureq::Body>) -> Result<T> {
    let refused = !response.status().is_success();
    // A state can outgrow the default 10 MB limit of a long run, and it comes from this machine.
    let reply: Value = response.body_mut().with_config().limit(u64::MAX).read_json()?;
    if refused {
        bail!("{}", reply["error"].as_str().unwrap_or("the server refused it"));
    }
    Ok(serde_json::from_value(reply)?)
}

/// A decision by its number (D3) within a run, or by its id.
fn find_decision<'a>(decisions: &'a [Decision], name: &str, run: Option<&str>) -> Option<&'a Decision> {
    let numbered = |decision: &&Decision| decision.dn.as_deref() == Some(name) && run.is_none_or(|run| decision.run == run);
    decisions.iter().find(numbered).or_else(|| decisions.iter().find(|decision| decision.id == name))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_option_may_repeat_and_keeps_its_order() {
        let arguments = ["--ticket", "T-1", "--option", "Yes|a", "--option", "No"].map(str::to_owned);
        let flags = Flags::parse(&arguments);
        assert_eq!(flags.get("ticket"), Some("T-1"));
        assert_eq!(flags.options, ["Yes|a", "No"]);
    }

    #[test]
    fn a_decision_is_found_by_its_number_in_a_run_or_by_its_id() {
        let decision =
            |id: &str, run: &str| Decision { id: id.to_owned(), run: run.to_owned(), dn: Some("D1".to_owned()), ..Decision::default() };
        let decisions = [decision("aa", "one"), decision("bb", "two")];
        let found = |name, run| find_decision(&decisions, name, run).map(|decision| decision.id.as_str());
        assert_eq!((found("D1", None), found("D1", Some("two")), found("bb", None)), (Some("aa"), Some("bb"), Some("bb")));
    }
}
