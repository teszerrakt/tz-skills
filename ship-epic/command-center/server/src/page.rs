//! The page, built by web-blood/build.ts into web-blood/dist and carried inside the binary. A debug build reads it from disk instead.

use axum::http::{StatusCode, Uri, header};
use axum::response::{IntoResponse, Response};
use rust_embed::RustEmbed;

use crate::refusal::Refusal;

#[derive(RustEmbed)]
#[folder = "../web-blood/dist"]
#[allow_missing = true]
struct Built;

pub async fn serve(uri: Uri) -> Response {
    let path = match uri.path().trim_start_matches('/') {
        "" => "index.html",
        path => path,
    };
    match Built::get(path) {
        Some(file) => ([(header::CONTENT_TYPE, file.metadata.mimetype().to_owned())], file.data).into_response(),
        None if path == "index.html" => {
            Refusal::new(StatusCode::INTERNAL_SERVER_ERROR, "this binary has no page: build web-blood/ first").into_response()
        }
        None => Refusal::not_found("not found").into_response(),
    }
}
