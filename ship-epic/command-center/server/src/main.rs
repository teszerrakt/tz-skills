//! The command center for /ship-epic runs, in one binary: the server, its page, its toasts, and the commands
//! sessions call. ship-ui.ts downloads it and passes every command through.

mod attention;
mod cards;
mod client;
mod config;
mod decisions;
mod desktop;
mod fields;
mod findings;
mod github;
mod page;
mod pictures;
mod questions;
mod refusal;
mod runs;
mod server;
mod sessions;
mod settings;
mod state;
mod store;
mod time;
mod toasts;
mod workers;

use std::path::Path;
use std::process::ExitCode;

use config::Config;
use desktop::host::Host;
use desktop::{card, notification};

fn main() -> ExitCode {
    let arguments: Vec<String> = std::env::args().skip(1).collect();
    let result = match arguments.iter().map(String::as_str).collect::<Vec<_>>().as_slice() {
        ["--version"] => {
            println!("{}", env!("CARGO_PKG_VERSION"));
            Ok(())
        }
        ["serve"] => in_runtime(async { server::serve(Config::from_env()).await }),
        ["toast-card", "--spec", spec] => in_runtime(card::show(Path::new(spec), &Config::from_env().data_dir)),
        ["toast-notification", "--spec", spec] => in_runtime(notification::show(Path::new(spec))),
        [command, ..] if client::COMMANDS.contains(command) => {
            Host::detect().and_then(|_| client::run(command, &arguments[1..], Config::from_env()))
        }
        _ => {
            eprintln!("usage: ship-ui.ts {} [--flags]", client::COMMANDS.join("|"));
            return ExitCode::from(2);
        }
    };
    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("ship-ui: {error:#}");
            ExitCode::FAILURE
        }
    }
}

fn in_runtime(work: impl Future<Output = anyhow::Result<()>>) -> anyhow::Result<()> {
    tokio::runtime::Runtime::new()?.block_on(work)
}
