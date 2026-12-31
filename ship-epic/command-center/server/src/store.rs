//! The one live state, saved to state.json and pushed to every open page on each change.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use anyhow::Context;
use tokio::sync::watch;

use crate::config::Config;
use crate::refusal::Result;
use crate::state::State;

pub struct Store {
    state: Mutex<State>,
    file: PathBuf,
    pub runs_dir: PathBuf,
    /// The state as one line of JSON, sent again after every save.
    json: watch::Sender<Arc<str>>,
}

impl Store {
    pub fn load(config: &Config) -> anyhow::Result<Self> {
        fs::create_dir_all(config.runs_dir()).context("could not make the data folder")?;
        let file = config.state_file();
        let state: State = if file.exists() {
            let saved = fs::read_to_string(&file).context("could not read the saved state")?;
            serde_json::from_str(&saved).with_context(|| format!("{} is not a state file", file.display()))?
        } else {
            State::default()
        };
        let (json, _) = watch::channel(serde_json::to_string(&state)?.into());
        Ok(Self { state: Mutex::new(state), file, runs_dir: config.runs_dir(), json })
    }

    /// The state to read. Never hold it across an await.
    pub fn read(&self) -> MutexGuard<'_, State> {
        self.state.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// Changes the state, saves it and tells every listener. A refused change saves nothing.
    pub fn change<T>(&self, change: impl FnOnce(&mut State) -> Result<T>) -> Result<T> {
        let mut state = self.read();
        let changed = change(&mut state)?;
        self.save(&state)?;
        Ok(changed)
    }

    /// The state as JSON, now and after every save.
    pub fn subscribe(&self) -> watch::Receiver<Arc<str>> {
        let mut json = self.json.subscribe();
        json.mark_changed();
        json
    }

    fn save(&self, state: &State) -> anyhow::Result<()> {
        write_json(&self.file, state)?;
        self.json.send_replace(serde_json::to_string(state)?.into());
        Ok(())
    }
}

/// Written aside and renamed, so a crash mid-write never leaves half a file.
pub fn write_json(file: &Path, value: &impl serde::Serialize) -> anyhow::Result<()> {
    let temporary = file.with_extension(format!("{}.tmp", std::process::id()));
    fs::write(&temporary, serde_json::to_string_pretty(value)?).with_context(|| format!("could not write {}", temporary.display()))?;
    fs::rename(&temporary, file).with_context(|| format!("could not replace {}", file.display()))
}

pub fn short_id() -> String {
    uuid::Uuid::new_v4().simple().to_string()[..8].to_owned()
}
