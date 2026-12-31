//! Shows a toast on the desktop. Every host's toast is a program with one contract
//! (docs/adr/0002-every-toast-is-its-own-process.md): it reads a JSON spec file and prints one answer line.

use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::{env, fs};

use anyhow::Context;
use serde::{Deserialize, Serialize};
use tokio::process::{Child, Command};

use super::assets::{WINDOWS_CARD, card_on_disk};
use super::card;
use super::host::{HOST, Host};
use super::process::{find_program, quiet};
use crate::state::{Choice, Theme};
use crate::store::short_id;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum Toast {
    Question(QuestionToast),
    /// A question to answer on its card, where its sources are.
    Look(EventToast),
    /// Something stopped and needs the user.
    Stop(EventToast),
    /// Good news, which passes by itself.
    Good(EventToast),
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct QuestionToast {
    pub tag: String,
    pub state: String,
    pub time: String,
    pub title: String,
    pub options: Vec<Choice>,
    /// Index into options, or -1 for none.
    pub recommended: i64,
    pub because: String,
    /// How many other questions wait behind this one.
    pub more: usize,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct EventToast {
    pub tag: String,
    pub state: String,
    pub time: String,
    pub title: String,
    pub body: String,
    /// The label on the button that opens the page.
    pub action: String,
}

/// What the spec file holds: the toast's own fields, and the appearance to draw it in.
#[derive(Serialize)]
struct Spec<'a> {
    #[serde(flatten)]
    toast: &'a Toast,
    theme: Theme,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Answered {
    Choice { choice: String, note: String },
    Open,
    Later,
    Timeout,
}

/// The program that shows this machine's toasts. Chosen once, when the server starts.
#[derive(Clone, Copy, Debug)]
pub enum Backend {
    WindowsCard,
    QmlCard,
    Notification,
}

impl Backend {
    /// The best one this machine can show, or None.
    pub fn available() -> Option<Self> {
        let has = |program| find_program(program).is_some();
        match *HOST {
            Host::Windows | Host::Wsl => has("powershell.exe").then_some(Self::WindowsCard),
            Host::LinuxDesktop if card::can_show() => Some(Self::QmlCard),
            Host::LinuxDesktop => has("notify-send").then_some(Self::Notification),
            Host::LinuxHeadless | Host::Mac => None,
        }
    }

    fn command(self, spec: &Path, data_dir: &Path) -> anyhow::Result<Command> {
        let own = |name: &str| -> anyhow::Result<Command> {
            let mut command = quiet(env::current_exe()?);
            command.args([name, "--spec"]).arg(spec);
            Ok(command)
        };
        match self {
            Self::QmlCard => own("toast-card"),
            Self::Notification => own("toast-notification"),
            Self::WindowsCard => {
                let script = HOST.path_for_desktop(&card_on_disk(&WINDOWS_CARD, data_dir)?);
                let mut command = quiet("powershell.exe");
                // WPF needs a single-threaded apartment, hence -STA.
                command.args(["-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-File", &script, "-Spec"]);
                command.arg(HOST.path_for_desktop(spec));
                Ok(command)
            }
        }
    }

    pub fn show(self, toast: &Toast, theme: Theme, data_dir: &Path) -> anyhow::Result<Shown> {
        let spec = env::temp_dir().join(format!("ship-ui-toast-{}.json", short_id()));
        fs::write(&spec, serde_json::to_string(&Spec { toast, theme })?).context("could not write the toast's spec")?;
        let shown = |spec: &Path| anyhow::Ok(self.command(spec, data_dir)?.stdout(Stdio::piped()).spawn()?);
        match shown(&spec) {
            Ok(child) => Ok(Shown { child, spec }),
            Err(error) => {
                fs::remove_file(&spec).ok();
                Err(error)
            }
        }
    }
}

/// A toast on the screen.
pub struct Shown {
    child: Child,
    spec: PathBuf,
}

impl Shown {
    /// Waits for the user, or for the toast to close by itself.
    pub async fn answer(mut self, closed: impl Future<Output = ()>) -> Answered {
        let stdout = self.child.stdout.take();
        let printed = async {
            let mut printed = Vec::new();
            if let Some(mut stdout) = stdout {
                tokio::io::AsyncReadExt::read_to_end(&mut stdout, &mut printed).await.ok();
            }
            String::from_utf8_lossy(&printed).into_owned()
        };
        tokio::pin!(printed);
        let printed = tokio::select! {
            printed = &mut printed => printed,
            () = closed => {
                self.close();
                printed.await
            }
        };
        self.child.wait().await.ok();
        fs::remove_file(&self.spec).ok();
        parse(&printed)
    }

    /// Asks the program to take its toast down, which it can only do when it is not simply killed.
    #[cfg(unix)]
    fn close(&mut self) {
        use nix::sys::signal::{Signal, kill};
        if let Some(pid) = self.child.id().and_then(|pid| i32::try_from(pid).ok()) {
            kill(nix::unistd::Pid::from_raw(pid), Signal::SIGTERM).ok();
        }
    }

    #[cfg(not(unix))]
    fn close(&mut self) {
        self.child.start_kill().ok();
    }
}

/// Reads the program's answer: "choice: <label>" and/or "text: <words>", or "open", "later", "timeout".
fn parse(printed: &str) -> Answered {
    let lines: Vec<_> = printed.lines().map(str::trim).collect();
    let after = |prefix| lines.iter().find_map(|line| line.strip_prefix(prefix)).unwrap_or_default().to_owned();
    let (choice, note) = (after("choice: "), after("text: "));
    if !choice.is_empty() || !note.is_empty() {
        Answered::Choice { choice, note }
    } else if lines.contains(&"open") {
        Answered::Open
    } else if lines.contains(&"later") {
        Answered::Later
    } else {
        Answered::Timeout
    }
}

/// Resolves when the server asks this toast program to stop.
pub async fn asked_to_close() {
    #[cfg(unix)]
    if let Ok(mut stop) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()) {
        stop.recv().await;
        return;
    }
    std::future::pending::<()>().await;
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[test]
    fn a_choice_and_typed_words_come_back_together() {
        let answered = Answered::Choice { choice: "Yes".to_owned(), note: "only on mobile".to_owned() };
        assert_eq!(parse("choice: Yes\r\ntext: only on mobile\r\n"), answered);
    }

    #[test]
    fn typed_words_alone_are_an_answer() {
        assert_eq!(parse("text: neither\n"), Answered::Choice { choice: String::new(), note: "neither".to_owned() });
    }

    #[test]
    fn open_and_later_pass_through() {
        assert_eq!(parse("open\n"), Answered::Open);
        assert_eq!(parse("later\n"), Answered::Later);
    }

    #[test]
    fn nothing_printed_as_from_a_killed_program_is_a_timeout() {
        assert_eq!(parse(""), Answered::Timeout);
    }

    #[test]
    fn the_spec_names_its_kind_and_theme_beside_its_fields() {
        let toast = Toast::Stop(EventToast {
            tag: "T-1".to_owned(),
            state: "stopped".to_owned(),
            time: "13:10".to_owned(),
            title: "A check failed".to_owned(),
            body: "lint".to_owned(),
            action: "Open".to_owned(),
        });
        let spec = json!({"kind": "stop", "tag": "T-1", "state": "stopped", "time": "13:10", "title": "A check failed", "body": "lint", "action": "Open", "theme": "dark"});
        assert_eq!(serde_json::to_value(Spec { toast: &toast, theme: Theme::Dark }).unwrap(), spec);
        assert_eq!(serde_json::from_value::<Toast>(spec).unwrap(), toast);
    }
}
