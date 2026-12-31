use std::env;
use std::path::PathBuf;
use std::time::Duration;

const DEFAULT_PORT: u16 = 4777;
/// The pilot's longest healthy silence was 27 minutes; its hidden stalls ran 29 and up.
const DEFAULT_QUIET_MINUTES: u64 = 30;

/// How long one `ask` request waits before telling the CLI to ask again.
pub const ANSWER_WAIT: Duration = Duration::from_secs(25);
/// /tz-skills:ship step 12 reads a missing bot check as "no bot" only ten minutes after `gh pr ready`.
pub const NO_BOT_AFTER: Duration = Duration::from_mins(10);
pub const PR_REFRESH: Duration = Duration::from_mins(2);
pub const SESSION_REFRESH: Duration = Duration::from_mins(1);

/// What the environment says: the same variables for the server and for the commands that call it.
#[derive(Clone, Debug)]
pub struct Config {
    pub port: u16,
    pub data_dir: PathBuf,
    pub toasts_silenced: bool,
    pub quiet_after: Duration,
}

impl Config {
    pub fn from_env() -> Self {
        let data_dir = match set("SHIP_UI_DATA") {
            Some(folder) => PathBuf::from(folder),
            None => home().join(".claude/orchestrate/ui"),
        };
        Self {
            port: number("SHIP_UI_PORT").unwrap_or(DEFAULT_PORT),
            data_dir,
            toasts_silenced: set("SHIP_UI_NO_PING").is_some(),
            quiet_after: Duration::from_mins(number("SHIP_UI_QUIET_MIN").unwrap_or(DEFAULT_QUIET_MINUTES)),
        }
    }

    pub fn origin(&self) -> String {
        format!("http://127.0.0.1:{}", self.port)
    }

    pub fn state_file(&self) -> PathBuf {
        self.data_dir.join("state.json")
    }

    pub fn runs_dir(&self) -> PathBuf {
        self.data_dir.join("runs")
    }

    pub fn pictures_dir(&self) -> PathBuf {
        self.data_dir.join("pictures")
    }

    /// Extra origins allowed to post, one per line, such as a `tailscale serve` address.
    pub fn origins_file(&self) -> PathBuf {
        self.data_dir.join("origins")
    }
}

pub fn home() -> PathBuf {
    env::home_dir().unwrap_or_default()
}

fn set(name: &str) -> Option<String> {
    env::var(name).ok().filter(|value| !value.is_empty())
}

fn number<T: std::str::FromStr>(name: &str) -> Option<T> {
    set(name)?.parse().ok()
}
