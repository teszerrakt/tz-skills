//! Times are ISO 8601 strings with milliseconds, the form the page and older state files use.

use std::time::Duration;

use jiff::{Timestamp, tz::TimeZone};

pub fn now() -> String {
    iso(Timestamp::now())
}

fn iso(at: Timestamp) -> String {
    at.strftime("%Y-%m-%dT%H:%M:%S%.3fZ").to_string()
}

/// How long ago a saved time was. None when it is missing or not a time.
pub fn since(iso: &str, at: Timestamp) -> Option<Duration> {
    let then: Timestamp = iso.parse().ok()?;
    Some(Duration::try_from(at.duration_since(then)).unwrap_or_default())
}

/// HH:MM on this machine's clock.
pub fn clock(iso: &str) -> String {
    let at: Timestamp = iso.parse().unwrap_or_else(|_| Timestamp::now());
    at.to_zoned_datetime(TimeZone::system()).strftime("%H:%M").to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_time_keeps_its_milliseconds() {
        let at: Timestamp = "2026-10-27T01:31:00.040Z".parse().unwrap();
        assert_eq!(iso(at), "2026-10-27T01:31:00.040Z");
    }

    #[test]
    fn a_missing_time_has_no_age() {
        assert_eq!(since("", Timestamp::now()), None);
    }
}
