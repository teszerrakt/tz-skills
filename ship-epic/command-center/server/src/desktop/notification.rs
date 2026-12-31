//! The fallback toast where the QML card cannot show: one desktop notification, through notify-send.
//! It never prints a "text:" line: a notification has no text field.

use std::path::Path;
use std::process::Stdio;
use std::time::Duration;

use anyhow::Context;
use tokio::io::{AsyncBufReadExt, BufReader};

use super::process::{output_of, quiet};
use super::toast::{Toast, asked_to_close};

/// Clicking the card itself, rather than one of its buttons. Most notification daemons show no button for it.
const CLICK_ACTION: &str = "default";
const OPEN_ACTION: &str = "open";
const OPTION_PREFIX: &str = "option-";
const ANSWER_TIME: Duration = Duration::from_mins(5);
const PASSING_TIME: Duration = Duration::from_secs(8);

#[derive(Debug)]
struct Notification {
    summary: String,
    body: String,
    /// Each button's id and label.
    actions: Vec<(String, String)>,
    /// Whether it passes by itself: no sound, and gone in seconds.
    passing: bool,
}

impl Notification {
    fn of(toast: &Toast) -> Self {
        let mut actions;
        let (summary, body) = match toast {
            Toast::Question(question) => {
                // The page shows each option's detail; the card keeps to the labels.
                actions = (0..)
                    .zip(&question.options)
                    .map(|(index, option)| {
                        let mark = if index == question.recommended { "✨ " } else { "" };
                        (format!("{OPTION_PREFIX}{index}"), format!("{mark}{}", option.label))
                    })
                    .collect::<Vec<_>>();
                let because = (!question.because.is_empty()).then(|| format!("Asked because: {}", question.because));
                let more = (question.more > 0).then(|| format!("{} more waiting", question.more));
                (&question.title, lines(&question.tag, &question.state, [because, more]))
            }
            Toast::Look(event) | Toast::Stop(event) | Toast::Good(event) => {
                actions = vec![(OPEN_ACTION.to_owned(), event.action.clone())];
                let body = (!event.body.is_empty()).then(|| event.body.clone());
                (&event.title, lines(&event.tag, &event.state, [body, None]))
            }
        };
        actions.push((CLICK_ACTION.to_owned(), "Open".to_owned()));
        Self { summary: summary.clone(), body, actions, passing: matches!(toast, Toast::Good(_)) }
    }

    fn shown_for(&self) -> Duration {
        if self.passing { PASSING_TIME } else { ANSWER_TIME }
    }

    fn notify_send_arguments(&self) -> Vec<String> {
        let urgency = if self.passing { "normal" } else { "critical" };
        let mut arguments = vec![
            "--print-id".to_owned(),
            "--app-name=Ship command center".to_owned(),
            format!("--urgency={urgency}"),
            format!("--expire-time={}", self.shown_for().as_millis()),
        ];
        if !self.passing {
            arguments.push("--hint=string:sound-name:message-new-instant".to_owned());
        }
        arguments.extend(self.actions.iter().map(|(id, label)| format!("--action={id}={label}")));
        arguments.extend([self.summary.clone(), escape_markup(&self.body)]);
        arguments
    }
}

fn lines(tag: &str, state: &str, rest: [Option<String>; 2]) -> String {
    let first = format!("{tag} · {state}");
    [Some(first)].into_iter().chain(rest).flatten().collect::<Vec<_>>().join("\n")
}

/// Daemons that render body markup would swallow a label such as "<Total>".
fn escape_markup(text: &str) -> String {
    text.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}

/// The answer line the card would print for the same click. None when it closed with nothing picked.
fn answer_line(toast: &Toast, clicked: &str) -> Option<String> {
    if clicked == OPEN_ACTION || clicked == CLICK_ACTION {
        return Some("open".to_owned());
    }
    let Toast::Question(question) = toast else { return None };
    let index: usize = clicked.strip_prefix(OPTION_PREFIX)?.parse().ok()?;
    Some(format!("choice: {}", question.options.get(index)?.label))
}

/// `ship-ui toast-notification --spec <file>`: shows the notification and prints its answer line.
pub async fn show(spec: &Path) -> anyhow::Result<()> {
    let spec = std::fs::read_to_string(spec).with_context(|| format!("could not read {}", spec.display()))?;
    let toast: Toast = serde_json::from_str(&spec).context("the spec is not a toast")?;
    let notification = Notification::of(&toast);

    let mut notify_send = quiet("notify-send").args(notification.notify_send_arguments()).stdout(Stdio::piped()).spawn()?;
    let stdout = notify_send.stdout.take().context("notify-send has no output")?;
    let mut printed = BufReader::new(stdout).lines();

    // --print-id puts the notification's id on the first line; the clicked action, if any, follows.
    let id = printed.next_line().await?.unwrap_or_default();
    let unanswered = tokio::select! {
        clicked = printed.next_line() => {
            let clicked = clicked?.unwrap_or_default();
            println!("{}", answer_line(&toast, clicked.trim()).unwrap_or_else(|| "later".to_owned()));
            return Ok(());
        }
        // A critical notification never expires on most daemons, so the timeout is kept here.
        () = tokio::time::sleep(notification.shown_for()) => "timeout",
        () = asked_to_close() => "later",
    };
    close(id.trim()).await;
    println!("{unanswered}");
    Ok(())
}

async fn close(id: &str) {
    let service = "org.freedesktop.Notifications";
    let path = "/org/freedesktop/Notifications";
    let method = "org.freedesktop.Notifications.CloseNotification";
    output_of("gdbus", &["call", "--session", "--dest", service, "--object-path", path, "--method", method, id], &[]).await;
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::desktop::toast::{EventToast, QuestionToast};
    use crate::state::Choice;

    fn question() -> Toast {
        let option = |label: &str, detail: &str| Choice { label: label.to_owned(), detail: detail.to_owned(), ..Choice::default() };
        Toast::Question(QuestionToast {
            tag: "TRA-12".to_owned(),
            state: "waiting for you".to_owned(),
            time: "13:10".to_owned(),
            title: "Show decimals on rupiah amounts?".to_owned(),
            options: vec![option("No", "reads 82.850.000"), option("Yes", "reads 82.850.000,00")],
            recommended: 1,
            because: "the ticket says 0 decimals".to_owned(),
            more: 2,
        })
    }

    fn event(body: &str) -> EventToast {
        EventToast {
            tag: "TRA-12".to_owned(),
            state: "stopped".to_owned(),
            time: "13:10".to_owned(),
            title: "A check failed".to_owned(),
            body: body.to_owned(),
            action: "Open in command center".to_owned(),
        }
    }

    #[test]
    fn a_question_lists_each_option_once_as_a_button_with_the_recommended_one_marked() {
        let card = Notification::of(&question());
        let labels: Vec<_> = card.actions.iter().map(|(_, label)| label.as_str()).collect();
        assert_eq!(labels, ["No", "✨ Yes", "Open"]);
        assert_eq!(card.summary, "Show decimals on rupiah amounts?");
        assert_eq!(card.body, "TRA-12 · waiting for you\nAsked because: the ticket says 0 decimals\n2 more waiting");
    }

    #[test]
    fn a_question_stays_up_and_sounds_while_good_news_passes_quietly() {
        let asked = Notification::of(&question()).notify_send_arguments();
        assert!(asked.contains(&"--urgency=critical".to_owned()) && asked.contains(&"--expire-time=300000".to_owned()));
        assert!(asked.iter().any(|argument| argument.contains("sound-name")));

        let good = Notification::of(&Toast::Good(event(""))).notify_send_arguments();
        assert!(good.contains(&"--urgency=normal".to_owned()) && good.contains(&"--expire-time=8000".to_owned()));
        assert!(!good.iter().any(|argument| argument.contains("sound-name")));
    }

    #[test]
    fn markup_in_the_body_is_escaped_so_a_label_like_total_survives() {
        let arguments = Notification::of(&Toast::Stop(event("the <Total> row & tax"))).notify_send_arguments();
        assert_eq!(arguments.last().unwrap(), "TRA-12 · stopped\nthe &lt;Total&gt; row &amp; tax");
    }

    #[test]
    fn a_click_becomes_the_same_line_the_card_prints() {
        assert_eq!(answer_line(&question(), "option-1").as_deref(), Some("choice: Yes"));
        assert_eq!(answer_line(&question(), "default").as_deref(), Some("open"));
        assert_eq!(answer_line(&Toast::Stop(event("")), "open").as_deref(), Some("open"));
        assert_eq!(answer_line(&question(), ""), None);
    }
}
