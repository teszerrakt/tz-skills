# tz-skills

Personal Claude Code skills:

- **`fe-design-*`, `ask-stakeholders`, `estimate-effort`** — the frontend design-doc pipeline: chart it, ask the open questions, size the build tickets, clean up after.
- **`address-review`, `spec-review`** — PR review handling: address the comments a review left, and check a change against the ticket that asked for it.
- **`ship`**, **`ship-epic`** — drive one ticket, frontend or backend, from tracker to a PR ready for review, CodeRabbit's comments worked, or a whole epic's worth of them at once.
- **`verify-backend`** — drive a backend change's real endpoints and assert the persisted state; `ship`'s backend proof.
- **`standup`** — daily standup drafting.
- **`setup-tz-skills`** — scaffold the per-repo config the skills above read.

## Skills

### Design docs

`/fe-design-map` charts a frontend design doc as a **closed** seven-ticket map on the issue tracker, then works the tickets across sessions. The three harvest tickets and the live capture run unattended and prove their output against a gate ledger, so a lazy harvest fails a check instead of passing quietly. Capture runs before grilling, so the grilling works from live responses rather than samples derived from code.

| Skill | Invocation | What it does |
| ----- | ---------- | ------------ |
| `fe-design-map` | you type it | Charts the map, then works its tickets |
| `figma-map` | model or you | Turns a Figma section into a published design map — pages, components, variant tables (interaction, copy, notes, status), crops, reuse badges, a decision list, question cards with the pictures they come from, review marks and comments — refreshed incrementally as the design changes |
| `ask-stakeholders` | model or you | Posts a batch of open questions as one public Slack thread, tailored per persona |
| `fe-design-cleanup` | model or you | Lists the fact bases on this machine and suggests which are safe to delete |
| `estimate-effort` | model or you | Sizes a ticket in man-days, calibrated on the repo's own estimated-versus-actual history |

`fe-design-map` runs `estimate-effort` **before** it publishes the build tickets, so the estimates decide where the slices merge rather than describe a split that already happened.

The pipeline also calls the grilling and domain-modeling skills from the [mattpocock skills](https://github.com/mattpocock/skills) plugin. A plugin skill's id is plugin-qualified — `mattpocock-skills:grilling`, not `grilling` — so `fe-design-map` checks the available-skills list for the real id before it invokes one, and degrades to interviewing you directly when the plugin is absent.

### Engineering

| Skill | Trigger |
| ----- | ------- |
| `address-review` | "address review", "respond to CodeRabbit", PR triage |
| `spec-review` | you type it — `/tz-skills:spec-review`, `/tz-skills:spec-review 650` |
| `ship` | model or you — `/tz-skills:ship TRA-470` |
| `ship-epic` | you type it — `/tz-skills:ship-epic TRA-415` |
| `verify-backend` | model or you — after server work, or from `ship` |

`spec-review` judges a diff against one contract and nothing else. Every requirement of the ticket becomes a ledger row, and a row is met only with an anchor into the diff — a `file:line` the diff actually touched. Every change the ticket did not ask for is classed a **stray** (it blocks), **implied** (a named ADR or RFC requires it), or **ambiguous** (the reviewer quotes two readings of one ticket line, so the ticket is the defect, not the diff). The strays go to the PR and the ambiguities go to the ticket, each behind its own confirmation.

It never reviews code quality — `/code-review` owns that axis — and it never fires on its own. See [ADR-0001](./docs/adr/0001-spec-review-owns-the-spec-axis-alone.md).

`ship` drives a ticket to a **PR marked ready for review**, works CodeRabbit's first comments, and stops there — it never merges. It owns the phase sequence, each delegate's brief, the gate between phases, and the aborts — every phase's judgment stays in the skill that already owns it, named by the repo's `## Delivery` config rather than hardcoded, which is what keeps the driver portable. Its one blocking gate sits before implementation: it diffs the ticket against the design and the code, settles what documented precedence settles, and asks only about the residue. Two reviews run locally and everything else waits for the push: the spec axis, which a bot cannot cover because it never sees the ticket, and one adversarial reviewer that judges code quality and hunts bugs, repeated with a fresh one until none finds anything serious; its findings come back schema-validated so the run can branch on severity and on whether a fix would land outside the ticket's scope. Before it, the author cleans the diff with Cursor's `deslop` skill; the reviewer applies Cursor's thermo-nuclear code quality review. Both texts are copied into `ship/references/upstream/`, and a weekly job opens a PR when Cursor changes them. Its phases are ordered so every code-mutating one finishes before anything verifies — a spec review run before the cleanup step judged a diff that step then edited. A ticket runs on the frontend track, the backend track, or both; only the proof differs, and the backend's is a live run against the PR's preview or a local namespace, recorded as a wire log. Design and the measurements behind it: [docs/ship-design.md](./docs/ship-design.md).

`ship-epic` drives every **takeable** ticket in one epic, each in its own background session running `/ship`. It owns which tickets it takes, how many run at once, what happens when one blocks, and the report you read afterwards — no phase judgment of its own. Sessions rather than subagents, because a subagent's grant carries no `ListAgents`, `SendMessage` or `AskUserQuestion`, and `/ship`'s gate exists to ask. Coordination is assigned in the spawn prompt rather than negotiated, since nothing reaches a session while it is working: each consumer session is told the paths it owns and the shared modules it imports rather than creates. A ticket whose gate finds residue **parks** while the others carry on, and the alarm fires only when no session can progress. A finished ticket's PR comes back from `/ship` ready and reviewed; an aborted one stays a draft whose body says why. Design and the probe evidence behind it: [docs/ship-epic-design.md](./docs/ship-epic-design.md).

### Productivity

| Skill | Trigger |
| ----- | ------- |
| `standup` | "standup", "what did I do yesterday", "standup summary" |

### Learning — moved out

`learn-from-doc`, `learn-from-zero`, and `learn-by-case` are gone. Use `teach` from the [mattpocock skills](https://github.com/mattpocock/skills) plugin instead: it keeps a stateful teaching workspace with a mission, learning records, reference docs, and lessons, rather than one Obsidian note per session. The shared `save-to-vault` procedure went with them, so nothing here writes to a vault any more.

Type it with the plugin prefix — `/mattpocock-skills:teach`. It is user-invoked, so no other skill can reach it and a bare `/teach` does not resolve.

## Install

```
/plugin marketplace add teszerrakt/tz-skills
/plugin install tz-skills@tz-skills
```

Every command carries the plugin's name: `/tz-skills:ship TRA-470`, `/tz-skills:spec-review 650`. A bare `/ship` does not resolve. The reviewer agents are named the same way, `tz-skills:tz-fresh-reviewer`. Why a plugin rather than symlinks: [ADR-0003](./docs/adr/0003-ship-as-a-claude-code-plugin.md).

Then run `/tz-skills:setup-tz-skills` once per repo to write the per-repo config below.

### Mods

Mods are Claude Code plugins with hooks, installed from the same marketplace.

| Mod | What it does |
| --- | ------------ |
| [`show-media`](plugins/show-media/README.md) | Shows images, videos and GIFs in a pane beside the chat (kitty or Ghostty) |
| [`t3-question-marker`](plugins/t3-question-marker/README.md) | One shape for every question an agent asks: cards in T3 Code, then the question picker, checked by a hook |

```
/plugin install show-media@tz-skills
/plugin install t3-question-marker@tz-skills
```

## Per-repo config

Several skills read config from the repository you invoke them in. Every file is per-developer and stays untracked, so no workspace identifier and no delivery data lives in this repo.

| File | Read by | Holds |
| ---- | ------- | ----- |
| `.claude/fe-design-map.md` | `fe-design-map`, `figma-map` | docs platform and home doc, API base URL, permissions source, Figma workspace, PRD home, tracker teams, doc authoring preferences |
| `.claude/delivery.md` | `ship`, `ship-epic` | the project's half of every phase, per track: commands, delegate skills, live target, migrations, parallel-run limits |
| `.claude/stakeholders.md` | `ask-stakeholders` | per colleague: handle, public channel, role, what they answer, and the register to write in |
| `.claude/standup.md` | `standup` | standup channel id, my Slack user id, GitHub login, and which ticket system to link |
| `.claude/estimate-calibration.md` | `estimate-effort` | the repo's estimated-versus-actual table, its floor and step size, and the diagnosed cause per miss |

Run `/tz-skills:setup-tz-skills` in a new repo to scaffold these. It detects what the repo already states — the remote, the token command, the ADR and RFC directories, the shared UI package — and asks only for what no file holds. It writes each ignore line **before** the file it covers, so a config file cannot exist unignored, and it ends by grepping its own output for leftover placeholders.

A skill whose config file is missing also asks for the values itself, then offers to write the file so the next run skips the questions. `estimate-effort` also labels its output **uncalibrated** until the file exists — an estimate calibrated on another codebase is a guess wearing a number.

`fe-design-map` writes its harvested facts to `~/.claude/fe-design-map/<repo>/<slug>/`, and `figma-map` to `~/.claude/figma-map/<repo>/<slug>/`. That directory is throwaway and is never pushed to a remote. `fe-design-cleanup` deletes it once the build tickets close.

## Developing

Load this checkout instead of the installed copy with `claude --plugin-dir .`. `bun install` turns on the pre-push hook, which runs:

| Check | Command | Where else |
| ----- | ------- | ---------- |
| Skill linter | `bun run lint:skills` | CI |
| Unit tests | `bun test` | CI |
| Eval cases of every changed or affected skill | `bun run evals` | pre-push only: it runs on your Claude login |

How a skill is laid out, what the linter enforces and how to write an eval case: [docs/authoring.md](./docs/authoring.md).
