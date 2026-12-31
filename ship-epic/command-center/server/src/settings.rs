//! What the user sets under the page's Settings: the toasts, the appearance, and the Claude profiles.

use serde_json::{Value, json};

use crate::fields::Fields;
use crate::findings::one_of;
use crate::refusal::{Refusal, Result};
use crate::sessions::set_profiles;
use crate::state::{State, Theme};

/// Changes the settings the body names and returns all of them. A refused one leaves every setting as it was.
pub fn change(state: &mut State, body: &Fields) -> Result<Value> {
    let toasts = body.flag("toasts");
    let theme: Option<Theme> = one_of(body, "theme")?;
    let sets_profiles = body.is_list("profiles");
    if toasts.is_none() && theme.is_none() && !sets_profiles {
        return Err(Refusal::bad_request("send toasts (true or false), theme (system, light or dark) or profiles (a list of folders)"));
    }
    if sets_profiles {
        set_profiles(state, body.list("profiles"))?;
    }
    state.toasts = toasts.unwrap_or(state.toasts);
    state.theme = theme.unwrap_or(state.theme);
    Ok(json!({"toasts": state.toasts, "theme": state.theme, "profiles": state.profiles}))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fields::body;

    #[test]
    fn the_theme_is_set_alone_or_with_the_others() {
        let mut state = State::default();
        assert_eq!(change(&mut state, &body(json!({"theme": "dark"}))).unwrap(), json!({"toasts": true, "theme": "dark", "profiles": []}));
        change(&mut state, &body(json!({"toasts": false}))).unwrap();
        assert_eq!((state.toasts, state.theme), (false, Theme::Dark));
        change(&mut state, &body(json!({"toasts": true, "theme": "light"}))).unwrap();
        assert_eq!((state.toasts, state.theme), (true, Theme::Light));
    }

    #[test]
    fn an_unknown_theme_is_refused_and_changes_nothing() {
        let mut state = State::default();
        let refused = change(&mut state, &body(json!({"theme": "sepia", "toasts": false}))).unwrap_err();
        assert!(format!("{refused:?}").contains("theme must be one of: system, light, dark"));
        assert!(state.toasts);
        assert!(format!("{:?}", change(&mut state, &body(json!({}))).unwrap_err()).contains("theme"));
    }
}
