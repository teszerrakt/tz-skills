//! The pictures on question cards. `ask` copies each one into the data folder, since a session's scratch files
//! can be gone before the user looks.

use std::fs;
use std::path::Path;

use anyhow::{Context, Result, bail};
use axum::http::header;
use axum::response::{IntoResponse, Response};
use serde_json::{Value, json};

use crate::refusal::Refusal;
use crate::store::short_id;

const TYPES: [(&str, &str); 5] =
    [("png", "image/png"), ("jpg", "image/jpeg"), ("jpeg", "image/jpeg"), ("webp", "image/webp"), ("gif", "image/gif")];

fn mime(name: &str) -> Option<&'static str> {
    let extension = Path::new(name).extension()?.to_str()?.to_lowercase();
    TYPES.iter().find(|(known, _)| *known == extension).map(|(_, mime)| *mime)
}

/// Copies every picture the card names, by a path from the card's own folder, and names the copy's address instead.
pub fn keep(card: &mut Value, card_dir: &Path, pictures_dir: &Path) -> Result<()> {
    for part in ["sources", "context", "options"] {
        for item in card.get_mut(part).and_then(Value::as_array_mut).into_iter().flatten() {
            let Some(image) = item.get("image").and_then(Value::as_str) else { continue };
            let from = card_dir.join(image);
            if mime(image).is_none() {
                bail!("{image} is no picture the page can show: use PNG, JPEG, WebP or GIF");
            }
            let extension = from.extension().unwrap_or_default().to_string_lossy().to_lowercase();
            let name = format!("{}.{extension}", short_id());
            fs::create_dir_all(pictures_dir)?;
            fs::copy(&from, pictures_dir.join(&name)).with_context(|| format!("could not copy {}", from.display()))?;
            item["image"] = json!(format!("/pictures/{name}"));
        }
    }
    Ok(())
}

pub fn serve(pictures_dir: &Path, name: &str) -> Response {
    let is_ours = name.chars().all(|letter| letter.is_ascii_alphanumeric() || letter == '.');
    let picture = mime(name).filter(|_| is_ours).and_then(|mime| Some((mime, fs::read(pictures_dir.join(name)).ok()?)));
    match picture {
        Some((mime, bytes)) => ([(header::CONTENT_TYPE, mime)], bytes).into_response(),
        None => Refusal::not_found("no such picture").into_response(),
    }
}

#[cfg(test)]
mod tests {
    use axum::http::StatusCode;

    use super::*;

    #[test]
    fn a_picture_is_copied_and_served_from_the_copy() {
        let (cards, data) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
        fs::write(cards.path().join("a.PNG"), "bytes").unwrap();
        let mut card = json!({"sources": [{"image": "a.PNG"}, {"quote": "x"}]});
        keep(&mut card, cards.path(), data.path()).unwrap();
        fs::remove_file(cards.path().join("a.PNG")).unwrap();

        let name = card["sources"][0]["image"].as_str().unwrap().strip_prefix("/pictures/").unwrap();
        assert_eq!(serve(data.path(), name).status(), StatusCode::OK);
        assert_eq!(serve(data.path(), "../state.json").status(), StatusCode::NOT_FOUND);
    }

    #[test]
    fn a_missing_picture_or_another_kind_of_file_is_refused() {
        let folder = tempfile::tempdir().unwrap();
        for (image, reason) in [("gone.png", "could not copy"), ("state.json", "no picture")] {
            let error = keep(&mut json!({"options": [{"image": image}]}), folder.path(), folder.path()).unwrap_err();
            assert!(error.to_string().contains(reason), "{error}");
        }
    }
}
