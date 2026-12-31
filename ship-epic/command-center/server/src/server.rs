//! The server for /ship-epic runs: workers post questions and status, the user answers in the browser or on a toast.
//! Listens on 127.0.0.1 only.

use std::convert::Infallible;
use std::net::{Ipv4Addr, SocketAddr};
use std::sync::Arc;
use std::{fs, io};

use anyhow::Context;
use axum::body::Bytes;
use axum::extract::{DefaultBodyLimit, FromRequest, Path, Request, State as Shared};
use axum::http::{HeaderMap, HeaderValue, StatusCode, header};
use axum::response::sse::{Event, Sse};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use futures_util::{Stream, StreamExt};
use jiff::Timestamp;
use serde_json::{Map, Value, json};
use tokio::sync::Notify;
use tokio_stream::wrappers::WatchStream;

use crate::config::{ANSWER_WAIT, Config, PR_REFRESH, SESSION_REFRESH};
use crate::desktop::toast::Backend;
use crate::fields::Fields;
use crate::refusal::{Refusal, Result};
use crate::state::{Answer, Decision, Finding, Question};
use crate::store::Store;
use crate::{attention, decisions, findings, github, page, pictures, questions, runs, sessions, toasts, workers};

const MAX_BODY_BYTES: usize = 1_000_000;

pub struct App {
    config: Config,
    store: Arc<Store>,
    toast_events: Arc<toasts::Events>,
    /// Asks for a fresh read of GitHub, or of the Claude sessions, before its timer is up.
    prs_wanted: Notify,
    sessions_wanted: Notify,
}

type AppState = Shared<Arc<App>>;

impl App {
    pub fn new(config: Config) -> anyhow::Result<Self> {
        let store = Arc::new(Store::load(&config)?);
        let app = Self { config, store, toast_events: Arc::default(), prs_wanted: Notify::new(), sessions_wanted: Notify::new() };
        Ok(app)
    }
}

pub async fn serve(config: Config) -> anyhow::Result<()> {
    let address = SocketAddr::from((Ipv4Addr::LOCALHOST, config.port));
    let listener = match tokio::net::TcpListener::bind(address).await {
        Ok(listener) => listener,
        // Another command started the server first: that one serves.
        Err(error) if error.kind() == io::ErrorKind::AddrInUse => return Ok(()),
        Err(error) => return Err(error).with_context(|| format!("could not listen on {address}")),
    };
    println!("ship-ui on {}", config.origin());

    let app = Arc::new(App::new(config)?);
    app.store
        .change(|state| Ok(runs::archive_other_runs(state, None, &app.store.runs_dir)?))
        .map_err(|refusal| anyhow::anyhow!("{refusal:?}"))?;
    start_toasts(&app);
    tokio::spawn(keep_prs_fresh(app.clone()));
    tokio::spawn(keep_sessions_fresh(app.clone()));

    axum::serve(listener, router(app)).await.context("the server stopped")
}

fn start_toasts(app: &App) {
    let Some(backend) = Backend::available().filter(|_| !app.config.toasts_silenced) else { return };
    let queue = toasts::Queue {
        store: app.store.clone(),
        events: app.toast_events.clone(),
        backend,
        data_dir: app.config.data_dir.clone(),
        origin: app.config.origin(),
    };
    tokio::spawn(queue.run());
}

/// Reads now, then again each time it is wanted or the wait is up, so two reads never run at once.
async fn keep_prs_fresh(app: Arc<App>) {
    loop {
        github::refresh(&app.store).await;
        tokio::time::timeout(PR_REFRESH, app.prs_wanted.notified()).await.ok();
    }
}

async fn keep_sessions_fresh(app: Arc<App>) {
    loop {
        sessions::refresh(&app.store).await;
        tokio::time::timeout(SESSION_REFRESH, app.sessions_wanted.notified()).await.ok();
    }
}

pub fn router(app: Arc<App>) -> Router {
    Router::new()
        .route("/api/state", get(state))
        .route("/api/events", get(events))
        .route("/api/attention", get(attention_items))
        .route("/api/runs", get(list_runs))
        .route("/api/runs/{id}", get(run_by_id))
        .route("/api/questions/{id}/wait", get(wait_for_answer))
        .route("/api/run", post(start_run))
        .route("/api/settings", post(change_settings))
        .route("/api/status", post(record_status))
        .route("/api/questions", post(ask))
        .route("/api/questions/{id}/answer", post(answer))
        .route("/api/questions/{id}/pass", post(pass))
        .route("/pictures/{name}", get(picture))
        .route("/api/decisions/{id}/revise", post(revise))
        .route("/api/findings", post(record_finding))
        .route("/api/findings/rule", post(rule_on_finding))
        .route("/api/followups", post(add_follow_up))
        .fallback(get(page::serve))
        .method_not_allowed_fallback(async || Refusal::not_found("not found"))
        .layer(DefaultBodyLimit::max(MAX_BODY_BYTES))
        .layer(axum::middleware::map_response(never_store))
        .with_state(app)
}

async fn never_store(mut response: Response) -> Response {
    response.headers_mut().insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    response
}

/// A POST body that may change the state: JSON, sent by a session's CLI or by our own page.
struct Posted(Fields);

impl FromRequest<Arc<App>> for Posted {
    type Rejection = Refusal;

    async fn from_request(request: Request, app: &Arc<App>) -> Result<Self> {
        refuse_from_elsewhere(request.headers(), &app.config)?;
        let body = Bytes::from_request(request, app).await.map_err(|_| Refusal::new(StatusCode::PAYLOAD_TOO_LARGE, "body too large"))?;
        if body.is_empty() {
            return Ok(Self(Fields::default()));
        }
        let fields: Map<String, Value> = serde_json::from_slice(&body).map_err(|error| Refusal::bad_request(error.to_string()))?;
        Ok(Self(fields.into()))
    }
}

fn refuse_from_elsewhere(headers: &HeaderMap, config: &Config) -> Result<()> {
    let sent = |name| headers.get(name).and_then(|value| value.to_str().ok()).unwrap_or_default();
    // A browser page on another site can post here; a worker's CLI sends no Origin at all.
    let origin = sent(header::ORIGIN);
    if headers.contains_key(header::ORIGIN) && !is_allowed(origin, config) {
        return Err(Refusal::new(StatusCode::FORBIDDEN, "origin"));
    }
    if !sent(header::CONTENT_TYPE).starts_with("application/json") {
        return Err(Refusal::new(StatusCode::UNSUPPORTED_MEDIA_TYPE, "json only"));
    }
    Ok(())
}

/// The extra origins are a file, not an env var: whichever command starts the server first would set its env.
fn is_allowed(origin: &str, config: &Config) -> bool {
    let extra = fs::read_to_string(config.origins_file()).unwrap_or_default();
    origin == config.origin() || origin == format!("http://localhost:{}", config.port) || extra.lines().any(|line| line.trim() == origin)
}

async fn state(Shared(app): AppState) -> impl IntoResponse {
    let json = app.store.subscribe().borrow().to_string();
    ([(header::CONTENT_TYPE, "application/json")], json)
}

/// Server-sent events: the whole state now, then again after every change.
async fn events(Shared(app): AppState) -> Sse<impl Stream<Item = std::result::Result<Event, Infallible>>> {
    Sse::new(WatchStream::new(app.store.subscribe()).map(|json| Ok(Event::default().data(json))))
}

async fn attention_items(Shared(app): AppState) -> Json<Vec<attention::Item>> {
    Json(attention::attention(&app.store.read(), app.config.quiet_after, Timestamp::now()))
}

async fn list_runs(Shared(app): AppState) -> Json<Vec<runs::Listing>> {
    let live = app.store.read().run.clone();
    Json(runs::list(live.as_ref(), &app.store.runs_dir))
}

/// The live state for the live run's id, an archive for any other.
async fn run_by_id(Shared(app): AppState, Path(id): Path<String>) -> Result<Response> {
    if app.store.read().run.as_ref().is_some_and(|run| run.id == id) {
        return Ok(state(Shared(app)).await.into_response());
    }
    Ok(Json(runs::archived(&app.store.runs_dir, &id)?).into_response())
}

/// The answer, or `{"pending": true}` after a while so the CLI asks again.
/// Long-polling keeps a sleeping laptop or a restarted server from losing the answer.
async fn wait_for_answer(Shared(app): AppState, Path(id): Path<String>) -> Result<Response> {
    let mut changes = app.store.subscribe();
    let answered = async {
        loop {
            changes.mark_unchanged();
            if let Some(answer) = questions::find(&app.store.read(), &id)?.answer.clone() {
                return Ok(answer);
            }
            if changes.changed().await.is_err() {
                return Err(Refusal::not_found("the server is stopping"));
            }
        }
    };
    match tokio::time::timeout(ANSWER_WAIT, answered).await {
        Ok(answer) => Ok(Json(answer?).into_response()),
        Err(_) => Ok(Json(json!({"pending": true})).into_response()),
    }
}

async fn start_run(Shared(app): AppState, Posted(body): Posted) -> Result<Response> {
    let run = app.store.change(|state| runs::start(state, &body, &app.store.runs_dir))?;
    app.sessions_wanted.notify_one();
    app.prs_wanted.notify_one();
    Ok(Json(run).into_response())
}

async fn change_settings(Shared(app): AppState, Posted(body): Posted) -> Result<Json<Value>> {
    let toasts = body.flag("toasts");
    let sets_profiles = body.is_list("profiles");
    if toasts.is_none() && !sets_profiles {
        return Err(Refusal::bad_request("send toasts (true or false) or profiles (a list of folders)"));
    }
    let settings = app.store.change(|state| {
        if sets_profiles {
            sessions::set_profiles(state, body.list("profiles"))?;
        }
        state.toasts = toasts.unwrap_or(state.toasts);
        Ok(json!({"toasts": state.toasts, "profiles": state.profiles}))
    })?;
    if sets_profiles {
        app.sessions_wanted.notify_one();
    }
    Ok(Json(settings))
}

async fn record_status(Shared(app): AppState, Posted(body): Posted) -> Result<Json<Value>> {
    let (recorded, has_session) = app.store.change(|state| {
        let recorded = workers::record_status(state, &body)?;
        // Queued before the save: the save is what wakes the toast queue.
        if let Some(toast) = recorded.toast.clone() {
            app.toast_events.push(toast);
        }
        let has_session = state.sessions.contains_key(&recorded.worker.ticket);
        Ok((recorded, has_session))
    })?;
    if !body.text("pr", 1).is_empty() || recorded.worker.stopped.is_some() {
        app.prs_wanted.notify_one();
    }
    if !has_session {
        app.sessions_wanted.notify_one();
    }
    Ok(Json(json!({"ok": true, "revisions": recorded.revisions})))
}

async fn ask(Shared(app): AppState, Posted(body): Posted) -> Result<(StatusCode, Json<Value>)> {
    let question = app.store.change(|state| questions::ask(state, &body))?;
    Ok((StatusCode::CREATED, Json(json!({"id": question.id}))))
}

async fn answer(Shared(app): AppState, Path(id): Path<String>, Posted(body): Posted) -> Result<Json<Answer>> {
    app.store.change(|state| questions::answer_from_request(state, &id, &body)).map(Json)
}

async fn pass(Shared(app): AppState, Path(id): Path<String>, Posted(_): Posted) -> Result<Json<Question>> {
    app.store.change(|state| questions::pass(state, &id)).map(Json)
}

async fn picture(Shared(app): AppState, Path(name): Path<String>) -> Response {
    pictures::serve(&app.config.pictures_dir(), &name)
}

async fn revise(Shared(app): AppState, Path(id): Path<String>, Posted(body): Posted) -> Result<Json<Decision>> {
    app.store.change(|state| decisions::revise(state, &id, &body)).map(Json)
}

async fn record_finding(Shared(app): AppState, Posted(body): Posted) -> Result<(StatusCode, Json<findings::Recorded>)> {
    let recorded = app.store.change(|state| findings::record(state, &body))?;
    let status = if matches!(recorded, findings::Recorded::Updated(_)) { StatusCode::OK } else { StatusCode::CREATED };
    Ok((status, Json(recorded)))
}

async fn rule_on_finding(Shared(app): AppState, Posted(body): Posted) -> Result<Json<Finding>> {
    app.store.change(|state| findings::rule(state, &body)).map(Json)
}

async fn add_follow_up(Shared(app): AppState, Posted(body): Posted) -> Result<(StatusCode, Json<Value>)> {
    app.store.change(|state| findings::add_follow_up(state, &body))?;
    Ok((StatusCode::CREATED, Json(json!({"ok": true}))))
}
