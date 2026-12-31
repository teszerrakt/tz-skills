//! Which Claude session works each ticket, read from `claude agents --json`.
//! Sessions are named after their ticket (ship-epic's spawn line); the orchestrator's name starts with the run id.

use std::path::PathBuf;

use futures_util::future::join_all;
use indexmap::{IndexMap, IndexSet};
use serde::Deserialize;
use serde_json::Value;

use crate::config::home;
use crate::desktop::process::output_of;
use crate::fields::cut;
use crate::refusal::{Refusal, Result};
use crate::state::{Session, State};
use crate::store::Store;

const MAX_PROFILES: usize = 8;
const ORCHESTRATOR: &str = "orchestrator";

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct Agent {
    id: Option<String>,
    session_id: Option<String>,
    name: Option<String>,
    /// An interactive session reports `status`, a background one `state`.
    status: Option<String>,
    state: Option<String>,
    cwd: Option<String>,
    started_at: Option<f64>,
}

fn expand_home(folder: &str) -> PathBuf {
    match folder.strip_prefix('~') {
        Some("") => home(),
        Some(rest) if rest.starts_with(['/', '\\']) => home().join(&rest[1..]),
        _ => PathBuf::from(folder),
    }
}

/// Sets the Claude config folders to read sessions from. Each profile lists only its own sessions,
/// and attach works only under the profile that owns the session.
pub fn set_profiles(state: &mut State, folders: &[Value]) -> Result<()> {
    let folders = folders.iter().map(|folder| cut(folder, 200).trim().to_owned()).filter(|folder| !folder.is_empty());
    let folders: Vec<_> = folders.collect::<IndexSet<_>>().into_iter().take(MAX_PROFILES).collect();
    // Listing a folder that is not there would create it, as an empty profile.
    if let Some(missing) = folders.iter().find(|folder| !expand_home(folder).exists()) {
        return Err(Refusal::bad_request(format!("no such folder: {missing}")));
    }
    state.profiles = folders;
    Ok(())
}

/// One profile's sessions, or None when it could not be read. An empty profile means this server's own.
async fn list_agents(profile: String) -> Option<Vec<(String, Agent)>> {
    let folder = expand_home(&profile);
    let env = if profile.is_empty() { vec![] } else { vec![("CLAUDE_CONFIG_DIR", folder.as_os_str())] };
    let printed = output_of("claude", &["agents", "--json"], &env).await?;
    let agents: Vec<Agent> = serde_json::from_str(&printed).ok()?;
    Some(agents.into_iter().map(|agent| (profile.clone(), agent)).collect())
}

/// Reads every profile's sessions and saves them when they changed.
pub async fn refresh(store: &Store) {
    let profiles = {
        let state = store.read();
        if state.run.is_none() {
            return;
        }
        if state.profiles.is_empty() { vec![String::new()] } else { state.profiles.clone() }
    };
    // A profile that could not be read says nothing about its sessions, so none is marked gone.
    let Some(agents) = join_all(profiles.into_iter().map(list_agents)).await.into_iter().collect::<Option<Vec<_>>>() else { return };

    let next = matched(&store.read(), agents.into_iter().flatten().collect());
    if next == store.read().sessions {
        return;
    }
    let saved = store.change(|state| {
        state.sessions = next;
        Ok(())
    });
    if let Err(refusal) = saved {
        eprintln!("could not save the sessions: {refusal:?}");
    }
}

/// The run's sessions by ticket. One seen before that no profile lists any more is marked gone.
fn matched(state: &State, mut agents: Vec<(String, Agent)>) -> IndexMap<String, Session> {
    let run_id = state.run.as_ref().map_or_default(|run| run.id.to_lowercase());
    let planned = state.run.iter().flat_map(|run| &run.tickets).map(|ticket| &ticket.ticket);
    let tickets: Vec<_> = planned.chain(state.workers.keys()).collect();
    let key_for = |name: &str| {
        let ticket = tickets.iter().find(|ticket| ticket.eq_ignore_ascii_case(name)).map(|ticket| (*ticket).clone());
        ticket.or_else(|| name.to_lowercase().starts_with(&run_id).then(|| ORCHESTRATOR.to_owned()))
    };

    let mut next = state.sessions.clone();
    for session in next.values_mut() {
        "gone".clone_into(&mut session.status);
    }
    // Oldest first: a session resumed under another profile after a usage limit is the newer one, and wins.
    agents.sort_by(|(_, a), (_, b)| a.started_at.unwrap_or_default().total_cmp(&b.started_at.unwrap_or_default()));
    for (profile, agent) in agents {
        let name = agent.name.unwrap_or_default();
        let Some(key) = key_for(&name) else { continue };
        let session = Session {
            id: agent.id.unwrap_or_default(),
            session_id: agent.session_id.unwrap_or_default(),
            name,
            status: agent.status.or(agent.state).unwrap_or_default(),
            cwd: agent.cwd.unwrap_or_default(),
            profile,
        };
        next.insert(key, session);
    }
    next
}

#[cfg(test)]
mod tests {
    use serde_json::json;
    use tempfile::TempDir;

    use super::*;
    use crate::state::{Run, Worker};

    fn state() -> State {
        let mut state = State { run: Some(Run { id: "epic-1".to_owned(), ..Run::default() }), ..State::default() };
        state.workers.insert("TRA-1".to_owned(), Worker::named("TRA-1"));
        state
    }

    fn agent(name: &str, id: &str, started_at: f64) -> (String, Agent) {
        let agent = Agent { id: Some(id.to_owned()), name: Some(name.to_owned()), started_at: Some(started_at), ..Agent::default() };
        (String::new(), agent)
    }

    #[test]
    fn a_session_is_matched_by_name_and_the_newer_one_wins() {
        let agents =
            vec![agent("tra-1", "new", 2.0), agent("TRA-1", "old", 1.0), agent("EPIC-1 lead", "lead", 1.0), agent("else", "x", 1.0)];
        let found = matched(&state(), agents);
        assert_eq!(found.len(), 2);
        assert_eq!((found["TRA-1"].id.as_str(), found[ORCHESTRATOR].id.as_str()), ("new", "lead"));
    }

    #[test]
    fn a_session_no_longer_listed_is_gone() {
        let mut state = state();
        state.sessions = matched(&state, vec![agent("TRA-1", "a", 1.0)]);
        assert_eq!(matched(&state, vec![])["TRA-1"].status, "gone");
    }

    #[test]
    fn a_profile_folder_that_does_not_exist_is_refused() {
        let folder = TempDir::new().unwrap();
        let here = json!(folder.path());
        let mut state = State::default();
        set_profiles(&mut state, &[here.clone(), here.clone(), json!("  ")]).unwrap();
        assert_eq!(state.profiles.len(), 1);
        assert!(set_profiles(&mut state, &[here, json!("/no/such/folder")]).is_err());
        assert_eq!(state.profiles.len(), 1);
    }
}
