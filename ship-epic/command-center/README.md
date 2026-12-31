# The command center

A local page for a `/tz-skills:ship-epic` run: what the run ships, the questions that wait for the user, every answer they gave or the orchestrator gave while they were away, every reviewer finding and what happened to it, each session's step, and the order the PRs merge in. It listens on `127.0.0.1` only. A Rust server and its page, written in Blood, ship as one binary, which `ship-ui.ts` downloads on first use, so it needs [Bun](https://bun.sh/) 1.1 or newer and nothing else, plus a desktop toolkit for the toasts (see Limits).

## Install

Link this folder as `~/.claude/ship-ui` (`ln -s <checkout>/ship-epic/command-center ~/.claude/ship-ui`), so an update to the checkout is the running version; on Windows, where a link needs admin rights, copy it and copy again after each update. Then name its commands in the delivery file's `### Parallel runs` (`setup-tz-skills` holds the template). Nothing starts it by hand: the first command that needs it downloads the binary (Linux x64, Windows x64 or Apple silicon) into `~/.claude/orchestrate/ui/bin/` and starts the server.

After an update, the server that is already running stays on the old version until it stops: `pkill -f 'ship-ui.* serve'`, and the next command starts the new one.

## Develop

- `web-blood/`: the page, in [Blood](https://github.com/anomalyco/blood) 0.0.28, which needs `wasm-ld` (in `lld`). `bun build.ts` writes the `dist/` the binary carries. Its `AGENTS.md` says what each part does.
- `web/`: the SolidJS page that came before it. Nothing ships it.
- `server/`: `cargo build` after the page is built. A debug build reads `web-blood/dist` from disk, so a rebuilt page needs only a reload, a release build embeds it. `SHIP_UI_BIN=<path to the binary>` makes `ship-ui.ts` run yours, and with `SHIP_UI_PORT` and `SHIP_UI_DATA` it stays clear of the real run.
- `server-blood/`: the same server in Blood too, not released yet: `ship-ui.ts` still downloads the Rust one. `bun embed.ts`, then `blood build --release -o ship-ui`. `bun parity.ts <rust binary> <blood binary>` compares the two, answer by answer.
- Raise `version` in `server/Cargo.toml` with every change to either: GitHub releases each version once, after the merge to `main`, and `ship-ui.ts` downloads by that number ([ADR 0004](../../docs/adr/0004-the-command-center-is-a-released-binary.md)).

## Commands

| Command | Run by | Does |
|---|---|---|
| `ship-ui.ts ask --ticket T --card <json>` | a session | puts one question on the page and on a toast, blocks until answered, prints `choice: <label>`, `text: <words>`, or both; then `by: orchestrator` and `decision: D<n>` when the orchestrator answered it |
| page: Ask stakeholder | the user | leaves a question open for the role its card names as `owner`: it moves to Waiting on others, its session goes on waiting, and `watch` prints `passed …` |
| `ship-ui.ts status` | a session | records its step, what it is doing, its model and its PR; prints `ok`, then one `revised:` line per answer the user changed |
| `ship-ui.ts run --file <json>` | the orchestrator | says what the run ships: `id`, `title`, `summary`, `repo`, `github`, `target`, `where`, and `tickets` as `{ticket, title, group, after, url}` |
| `ship-ui.ts followup` | the orchestrator | records one follow-up sentence and its anchor |
| `ship-ui.ts watch [--every 30]` | the orchestrator, in the background | runs until killed; prints one line per new thing to act on: an open question, a ticket that handed its review wait over once the bot and CI have finished, a finished ticket whose PR has review threads open, CI failing or a conflict with its base once the ticket in its `after` has merged (`resume …`), a session that stopped `held-draft` (`held …`) and, once the ticket it merges after has merged, its turn (`next …`), a worker that stopped for any reason other than done, a worker that posted no status for 30 minutes (`quiet …`) |
| page: Needs you | the user | a finding a reviewer left open on a finished ticket gets **Accept for now** (saved as a follow-up) or **Send back to fix** (`watch` prints `resume <ticket>: the user asked to fix <id>`) |
| `ship-ui.ts questions` | the orchestrator | prints each open question with its id and options, `*` on the recommended one |
| `ship-ui.ts answer --id <id> --choice <label> [--note ...] --as orchestrator` | the orchestrator, under `--afk` | answers one question as itself, recorded as a numbered unattended decision |
| `ship-ui.ts revise --decision D<n> --choice <label> [--note ...]` | the orchestrator | passes on a change the user typed in chat; the same flow as the page's Change button |
| `ship-ui.ts finding --ticket T --id F<n> --by <who> --severity <s> --claim ... [--anchor path:line] --outcome <o>` | a session, the orchestrator | records one reviewer finding; the same id again updates it |
| `ship-ui.ts finding --ticket T --by <who> --verdict <v>` | a session, the orchestrator | records one whole review's result, such as `BLOCK` or `PASS_WITH_NOTES` |
| `ship-ui.ts profiles [--set "<folder>,<folder>"]` | the user, the orchestrator | prints, or sets, the Claude config folders sessions are read from; `--set ""` clears it |
| `ship-ui.ts open` | anyone | opens the page |

A card is one JSON file, the same one the `question-marker` skill's `card.ts` takes ([the fields](../references/question-card.md)): what the question closes, every source that disagrees, what each option looks like, the recommendation. The server refuses one with a part missing. `ask` copies its pictures into `pictures/` beside the state, since a session's own files may be gone before you look. A mock's HTML is drawn in a frame that runs no scripts. A question that needs none of that can still be given as flags: `--question`, `--option "Label|what I see"`, `--recommended`, `--because`, `--example`.

`status --stopped` takes one reason: `question`, `waiting-slot`, `usage-limit`, `blocked-by-ticket`, `gate-failed`, `review`, `held-draft`, `done` or `merged`. `review` hands the wait for the review bot and CI to the command center: `watch` prints `resume <ticket>: …` once both have finished. `held-draft` leaves the PR a draft for the orchestrator to review and mark ready: `watch` prints `held <ticket>: …` on each such stop, and `next <ticket>: …` once, when the ticket in its `after` has merged.

`finding --severity` takes `blocker`, `major`, `minor` or `note`; `--outcome` takes `open`, `fixed`, `refused`, `withdrawn` or `held`. `--by` names the judge: `row check`, `adversarial review`, `spec review`, `second opinion`, `fallback review` or `orchestrator`.

## What it reads for itself

PR and merge state, through `gh`, every two minutes and after each `status`. A PR reads `can merge now` only when the ticket it waits for is merged, it is not a draft, its session finished, it has no conflict, CI is green, no review thread is open, and the bot either reviewed it, was rate limited, or the repo runs none. CodeRabbit's own check is left out of CI, because it reads green on a PR it never reviewed.

## Limits

- A question whose card has sources cannot be answered on its toast, which has no room for them: **Open the card** opens the page at the question.
- A toast closes itself once its question is answered anywhere else. A run sent with `"afk": true` starts with toasts off; the switch under the header's **Settings** turns them on or off for the live run.
- **Settings** also holds the appearance, `system` (the default), `light` or `dark`, for the page and the toasts alike. It is kept with the state and outlives a run; `system` follows the desktop, and a `notify-send` toast looks as the desktop draws it.
- Toasts show on Windows (`toast.ps1`, WPF), from Windows itself or from WSL, which reaches `powershell.exe`; and on a Linux desktop. Both are set in the page's typeface, from `fonts/`, which the server writes out beside them. On Linux the card is `toast-card.qml`, the same design in Qt Quick, which needs Qt 6's `qml` runtime (`qt6-declarative`), `layer-shell-qt` and a Wayland compositor that supports layer shell (Hyprland, Sway, KDE; not GNOME). Without them the toast is a desktop notification through `notify-send`. On macOS, and on Linux without a display (over SSH), the page and the blocking `ask` still work; nothing pops up. Each toast is its own process with one contract: [ADR 0002](../../docs/adr/0002-every-toast-is-its-own-process.md).
- Under WSL the page is at the same `http://127.0.0.1:4777` in the Windows browser. Run one command center, not one on each side. They share the address: with the Windows one started first, the browser shows it while WSL sessions write to the other; with the WSL one first, the Windows one exits without a word.
- State is one JSON file, `~/.claude/orchestrate/ui/state.json`, holding one live run. When `run` names a new id, everything that belongs to another run moves to `runs/<id>.json` beside it; the header's picker shows those read only.
- Each ticket shows its session's `claude attach <id>` and session id, read from `claude agents --json` by matching the session's name to the ticket; the orchestrator is the session whose name starts with the run id.
- A machine with more than one Claude profile (`CLAUDE_CONFIG_DIR`) names them under the header's **Settings**, or with `ship-ui.ts profiles --set "~/.claude,~/.claude-work"`. It is a setting kept with the state, and it outlives a run. Each profile sees only its own sessions, so with none set the page shows those of the profile that started the server. With some set, every one is read, and each session prints `CLAUDE_CONFIG_DIR=<folder> claude attach <id>` with the folder that owns it. A folder that does not exist is refused. A ticket with a session in two profiles shows the newer one.
- Below 900 px wide, as on a phone, the page is one column with its tabs along the bottom, and the tickets get a tab of their own. To open it from a phone, put it behind `tailscale serve --bg --https=8443 http://127.0.0.1:4777` and write the `https://<machine>.<tailnet>.ts.net:8443` origin into `~/.claude/orchestrate/ui/origins`, one per line. Without that line the phone can read the page but not answer. Never list a public origin: anything listed there can answer for the user. Give it a port of its own: a phone that once opened another app at the bare address keeps that app's cached copy there.
- `SHIP_UI_PORT` moves it off 4777, `SHIP_UI_DATA` moves the state, `SHIP_UI_NO_PING` silences the toasts, `SHIP_UI_HOST` overrides which desktop it detects (`windows`, `wsl`, `linux-desktop`, `linux-headless`, `mac`), `SHIP_UI_QUIET_MIN` moves the `quiet` line off 30 minutes.
