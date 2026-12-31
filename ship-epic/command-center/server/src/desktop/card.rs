//! The card on a Linux desktop, drawn by toast-card.qml. It needs Qt's QML runtime, the layer-shell-qt module,
//! and a Wayland compositor that speaks layer shell, which GNOME's does not.

use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::{env, fs};

use anyhow::Context;

use super::assets::{QML_CARD, card_on_disk};
use super::process::{find_program, quiet};
use super::toast::{Toast, asked_to_close};

/// QML can only write to the log, so the card logs each answer line behind this.
const ANSWER_MARKER: &str = "ship-ui-answer: ";

/// The `qml` runtime, not `qmlscene`: qmlscene reads every argument as another file to open, the spec included.
const QML_RUNTIMES: [&str; 2] = ["/usr/lib/qt6/bin/qml", "/usr/lib64/qt6/bin/qml"];
const QML_MODULE_DIRS: [&str; 4] =
    ["/usr/lib/qt6/qml", "/usr/lib64/qt6/qml", "/usr/lib/x86_64-linux-gnu/qt6/qml", "/usr/lib/aarch64-linux-gnu/qt6/qml"];

fn qml_runtime() -> Option<PathBuf> {
    find_program("qml6").or_else(|| QML_RUNTIMES.iter().map(PathBuf::from).find(|path| path.exists()))
}

pub fn can_show() -> bool {
    let desktop = env::var("XDG_CURRENT_DESKTOP").unwrap_or_default().to_lowercase();
    env::var_os("WAYLAND_DISPLAY").is_some_and(|display| !display.is_empty())
        && !desktop.contains("gnome")
        && qml_runtime().is_some()
        && QML_MODULE_DIRS.iter().any(|dir| Path::new(dir).join("org/kde/layershell/qmldir").exists())
}

/// `ship-ui toast-card --spec <file>`: shows the card and prints its answer line.
pub async fn show(spec: &Path, data_dir: &Path) -> anyhow::Result<()> {
    let spec = fs::read_to_string(spec).with_context(|| format!("could not read {}", spec.display()))?;
    let toast: Toast = serde_json::from_str(&spec).context("the spec is not a toast")?;
    let runtime = qml_runtime().context("no QML runtime: install qt6-declarative")?;

    let mut card = quiet(runtime)
        .arg(card_on_disk(&QML_CARD, data_dir)?)
        .args(["--", &spec])
        // Makes the card a layer-shell surface, which is what lets it sit in the screen corner.
        .env("QT_QPA_PLATFORM", "wayland")
        .env("QT_WAYLAND_SHELL_INTEGRATION", "layer-shell")
        // Qt learns whether the desktop is light or dark from the portal, and asks it only with this theme.
        .env("QT_QPA_PLATFORMTHEME", "xdgdesktopportal")
        // Without a terminal on stderr, Qt logs to the journal instead, and the answer never gets here.
        .env("QT_FORCE_STDERR_LOGGING", "1")
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()?;
    if !matches!(toast, Toast::Good(_)) {
        quiet("canberra-gtk-play").args(["-i", "message-new-instant"]).stdout(Stdio::null()).kill_on_drop(false).spawn().ok();
    }

    let mut log = Vec::new();
    if let Some(mut stderr) = card.stderr.take() {
        tokio::select! {
            read = tokio::io::AsyncReadExt::read_to_end(&mut stderr, &mut log) => { read?; }
            () = asked_to_close() => {}
        }
    }
    // Also ends a card that is still up because the question was answered somewhere else.
    card.kill().await.ok();
    println!("{}", answer_lines(&String::from_utf8_lossy(&log)));
    Ok(())
}

/// Everything else in the log is Qt's own noise.
fn answer_lines(log: &str) -> String {
    let lines: Vec<_> = log.lines().filter_map(|line| Some(line.split_once(ANSWER_MARKER)?.1.trim())).collect();
    if lines.is_empty() { "timeout".to_owned() } else { lines.join("\n") }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_answer_is_read_out_of_qts_log() {
        let log = "qt.qpa: something\nqml: ship-ui-answer: choice: Yes\nqml: ship-ui-answer: text: on mobile \n";
        assert_eq!(answer_lines(log), "choice: Yes\ntext: on mobile");
        assert_eq!(answer_lines("qt.qpa: something\n"), "timeout");
    }
}
