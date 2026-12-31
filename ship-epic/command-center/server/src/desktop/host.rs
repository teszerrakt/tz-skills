//! Which desktop this process can reach. Every OS-specific job looks itself up by host.

use std::path::Path;
use std::sync::LazyLock;
use std::{env, fs};

use anyhow::bail;
use strum::{Display, EnumString, VariantNames};

use super::process::run;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Display, EnumString, VariantNames)]
#[strum(serialize_all = "kebab-case")]
pub enum Host {
    Windows,
    Wsl,
    LinuxDesktop,
    LinuxHeadless,
    Mac,
}

struct Machine<'a> {
    os: &'a str,
    kernel: &'a str,
    has_display: bool,
    chosen: Option<&'a str>,
}

impl Host {
    pub fn detect() -> anyhow::Result<Self> {
        let is_set = |name| env::var_os(name).is_some_and(|value| !value.is_empty());
        Self::of(&Machine {
            os: env::consts::OS,
            kernel: &fs::read_to_string("/proc/sys/kernel/osrelease").unwrap_or_default(),
            // A claude started from an SSH shell or a service has no display to show anything on.
            has_display: is_set("WAYLAND_DISPLAY") || is_set("DISPLAY"),
            chosen: env::var("SHIP_UI_HOST").ok().as_deref(),
        })
    }

    fn of(machine: &Machine) -> anyhow::Result<Self> {
        if let Some(name) = machine.chosen.filter(|name| !name.is_empty()) {
            let Ok(host) = name.parse() else { bail!("SHIP_UI_HOST must be one of: {}", Self::VARIANTS.join(", ")) };
            return Ok(host);
        }
        Ok(match machine.os {
            "windows" => Self::Windows,
            "macos" => Self::Mac,
            _ if machine.kernel.to_lowercase().contains("microsoft") => Self::Wsl,
            _ if machine.has_display => Self::LinuxDesktop,
            _ => Self::LinuxHeadless,
        })
    }

    /// Under WSL a Windows program needs a Windows path; everywhere else a path is already right.
    pub fn path_for_desktop(self, path: &Path) -> String {
        let path = path.to_string_lossy().into_owned();
        if self != Self::Wsl {
            return path;
        }
        windows_path(&path).unwrap_or(path)
    }
}

fn windows_path(path: &str) -> Option<String> {
    run("wslpath", &["-w", path]).map(|printed| printed.trim().to_owned())
}

/// This machine's host, for the parts that cannot report a bad `SHIP_UI_HOST`. `main` checks it first.
pub static HOST: LazyLock<Host> = LazyLock::new(|| Host::detect().unwrap_or(Host::LinuxHeadless));

#[cfg(test)]
mod tests {
    use super::*;

    const LINUX: Machine = Machine { os: "linux", kernel: "7.3.0-4-cachyos", has_display: false, chosen: None };

    fn host(machine: &Machine) -> Host {
        Host::of(machine).unwrap()
    }

    #[test]
    fn windows_and_macos_are_named_by_the_os() {
        assert_eq!(host(&Machine { os: "windows", kernel: "", ..LINUX }), Host::Windows);
        assert_eq!(host(&Machine { os: "macos", kernel: "", ..LINUX }), Host::Mac);
    }

    #[test]
    fn wsl_is_its_own_host_display_or_not() {
        assert_eq!(host(&Machine { kernel: "6.6.87.2-microsoft-standard-WSL2", has_display: true, ..LINUX }), Host::Wsl);
    }

    #[test]
    fn linux_is_a_desktop_only_with_a_display() {
        assert_eq!(host(&Machine { has_display: true, ..LINUX }), Host::LinuxDesktop);
        assert_eq!(host(&LINUX), Host::LinuxHeadless);
    }

    #[test]
    fn a_chosen_host_overrides_detection_and_must_exist() {
        assert_eq!(host(&Machine { has_display: true, chosen: Some("linux-headless"), ..LINUX }), Host::LinuxHeadless);
        let refused = Host::of(&Machine { chosen: Some("hyprland"), ..LINUX }).unwrap_err().to_string();
        assert_eq!(refused, "SHIP_UI_HOST must be one of: windows, wsl, linux-desktop, linux-headless, mac");
    }
}
