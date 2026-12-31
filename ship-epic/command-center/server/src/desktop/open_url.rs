use std::process::Command;

use super::host::{HOST, Host};
use super::process::launch_detached;

/// Opens the URL in the desktop's browser. Does nothing on a host without a desktop.
pub fn open_url(url: &str) {
    let mut command = match *HOST {
        Host::LinuxHeadless => return,
        Host::LinuxDesktop => Command::new("xdg-open"),
        Host::Mac => Command::new("open"),
        Host::Windows | Host::Wsl => {
            let mut start = Command::new("cmd.exe");
            start.args(["/c", "start", ""]);
            start
        }
    };
    if *HOST == Host::Wsl {
        // cmd.exe refuses a WSL folder as its working directory, so it starts from the Windows drive.
        command.current_dir("/mnt/c");
    }
    if let Err(error) = launch_detached(command.arg(url)) {
        eprintln!("could not open {url}: {error}");
    }
}
