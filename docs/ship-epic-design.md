# `/ship-epic` — design

Status: built, apart from the reordered `/ship` phase list. Decided 2026-09-09
in a grilling session, against capability probes run on the machine rather than
documentation. Every claim below that a tool can or cannot do something was
tested; where it was not, it says so.

## What it is

`/ship-epic TRA-415` takes an epic, picks the tickets that can start now, and
drives each one through `/ship` to a PR ready for review. It owns four things: which
tickets to take, how many run at once, what happens when one blocks, and what
the human reads afterwards. Every phase's judgment stays in `/ship`, which is
already the single-ticket orchestrator.

The human writes the epic and the ticket breakdown. `/ship-epic` writes no
tickets.

## Non-goals

- **Writing to the tracker.** Follow-ups are listed in the run report for the
  user to pass to `/to-tickets`. Creating them unprompted is refused by the
  user's own standing preference.
- **Editing `/ship`.** The reordered phase list below is a change to `/ship`,
  made in `/ship`, not a wrapper around it.
- **Merging.** No run merges anything.

`/ship` promoted nothing when this was written, so `/ship-epic` did it. Since
2026-09-14 `/ship` step 12 promotes its own PR and works the review; see *After
the PR opens*.

## Backend tickets

Added 2026-09-23, when `/ship` gained a backend track. Measured on this
machine, not read from docs:

- **Two concurrent `encore test` runs collide.** Every worktree shares one app
  id, so one test cluster and one pair of databases. Each run drops and
  recreates them, and the daemon log holds `database "ledger" is being accessed
  by other users` from two runs on 2026-09-16. Back-to-back runs are safe. So
  the test command goes under `Serialized steps`; `encore test` takes no
  namespace flag.
- **`encore run` isolates only by namespace** (`-n`), with `--port` per
  process. A shared namespace breaks the branch with fewer migrations.
- **Migration numbers are reserved in the spawn prompt.** Siblings are on no
  branch the others can see, so a check against main alone misses them.
- **A frontend ticket blocked by this run's backend PR builds on main, not on
  that branch.** klay's API client is hand-written, so the frontend compiles
  without the backend branch; its proof points at the backend's preview or
  local server. Stacking would re-show the backend commits once it squashes.
  This is what lets an unattended run get past its first backend ticket.
- **`Max sessions` defaults to 2**, set by memory: each backend session may
  hold a server, and each frontend one a dev server and a browser.

Considered and set aside: Daytona sandboxes, which run the same `encore run`
in a rented box and on the lower tiers cannot reach `encore.dev`; and pointing
sessions at staging, which no Encore command supports for branch code.

## Sessions, not subagents

This is the load-bearing discovery, and it inverts the obvious design.

An Agent-tool subagent cannot coordinate and cannot ask. Probed directly with
two sibling subagents:

- `ListAgents` is **absent from a subagent's grant entirely**, even for an agent
  declared `Tools: *`. `ToolSearch` for it returns `No matching deferred tools
  found`.
- Sibling addressing fails in both directions: `No agent named '<sibling>' is
  reachable`, across three name spellings.
- Neither sibling received an inbound message across ~8 tool rounds.
- `AskUserQuestion` is stripped from subagents by the same filter.

`SendMessage`'s own documentation gives the mechanism: *"if you are a subagent,
your send goes out under your parent session's address, and any reply is
delivered to the parent session's conversation, not to you."*

A real session has none of those limits. A `claude --bg -n <name>` session's
tool roster contains `ListAgents`, `SendMessage`, `AskUserQuestion` and
`PushNotification`. Proven by round trip: a message reached `peer-alpha`, which
enumerated `peer-beta` in its own `ListAgents` output and replied.

So `/ship-epic` spawns sessions, and the orchestrator is itself a
`claude --bg -n orchestrator` session. Three consequences follow, and they are
why the rest of this design is simple:

1. A session can ask the user, so `/ship`'s reconcile gate needs no headless
   variant.
2. Sessions are separate processes, so one parked ticket does not hold up the
   others.
3. `claude agents --json` reports `status` and `waitingFor`, so a blocked
   session is detectable from outside.

## Selection

A ticket is takeable when its `statusType` is `backlog` or `unstarted`, its
`blockedBy` relations are all complete, and no open PR names it.

The `ready-for-agent` label is **required but not a trigger**. It does not
discriminate: all 13 children of TRA-415 carry it, including the nine already
Done. It is a veto — removing it parks a ticket — and nothing more.

Six tickets per run. The binding constraint is how many PRs the user will read
in one sitting, not the machine; a dozen unreviewed PRs is worse than four
because the later ones rot while the earlier ones are worked.

## Waves and file ownership

Nothing can reach a running session mid-flight — a subagent cannot receive at
all, and a session cannot block waiting for a reply. So coordination is
assigned before any agent starts, never negotiated.

The epic body declares its own waves. TRA-415: *"B1 and B2 run together, then
B3, then B4, then P1, then P2/P3/P4/P5 run together, then P6."* An epic that
declares none runs serial.

**The backbone wave runs serial. Consumer waves run three at a time.** Almost
all collision risk lives in the backbone, because that is the wave whose job is
inventing shared files; consumers mostly add inside their own route folder. Two
parallel agents that each need the same helper will each invent one, both PRs
will pass CI, and both will pass `/spec-review` — neither is a stray against
its own ticket. The duplication is invisible until a human reads both PRs.

Each consumer session's spawn prompt names the paths it owns and the shared
modules it must import rather than create.

Three sessions, each pinned `--concurrency=2`. The box has 16 cores and 15 GB
RAM with ~12 GB free, so RAM is the limit, not CPU. The sharper reason for the
pin is ADR-027 §10: turbo's default concurrency already stacks vitest workers
until 5-second-timeout tests fail on timing alone. Under an auto-fix loop a
load-induced failure is worse than noise, because the fixer tries to fix it.

## The reordered flow

`/ship` ran phase 6 (`/spec-review`) before phase 7 (simplify), which deletes
and collapses code. The verdict was therefore computed against a diff that no
longer existed: anchors could be gone, and simplify's own edits were never
audited. Adding an adversarial reviewer would have doubled the same defect.

Every code-mutating phase now finishes before anything verifies:

```
0   bootstrap worktree        + branch-name rule, + settings.local.json
1+2 intake + reconcile        merged; hands over paths, not prose
      GATE                    residue asks the user; that ticket parks
3   plan + reuse grep         owns cross-repo reuse alone
4   implement
5   test + lint               /fe-test, plus turbo lint
5b  verify-frontend           pixel diff + interaction; EDITS code
5c  /run smoke                boot, load the changed route, console clean
7   simplify                  last code-mutating phase
8   Opus adversarial          fixes scoped; see below
6   SPEC REVIEW               moved last, audits everything above
9   shoot + assert            /ui-shots
9b  verify live               conditional, serialized
10  draft PR
```

Phase 1 handing prose to phase 2 was the other defect: phase 2 has to **diff**
acceptance criteria against design frames, code and migrations, and a summary
cannot be diffed. Merged, so the reconcile reads what intake found.

Lint moves local. CI runs `lint test typecheck build`, and `/ship` ran neither
lint nor the full gate, so a lint slip surfaced 9–10 minutes after the PR
opened. With auto-fix on, that is a full CI round trip per slip.

## The ready gate

**Added 2026-11-27, opt-in through `Ready gate: hold`.** Measured on klay's
TRA-698 run 4: six PRs, all marked ready by step 12, then every fix round, every
CodeRabbit thread fix, every bring-over after a sibling merged and one empty
re-trigger commit pushed to a ready PR. Each push started about 12 CI jobs; the
run's PRs took 6 to 30 starts each, and the team's daily allowance of 200 ran out
by midday. klay's CI and CodeRabbit already skip drafts, so the fix was to keep
the PR a draft until it is about to merge, not to change CI.

- Every PR stays a draft after step 11 (`--stopped held-draft`). The
  orchestrator's three reviewers run on the draft, so the bot's late review is a
  final pass, not the first one.
- A PR nothing depends on is marked ready once that review is clean, so it keeps
  the bot's early read. A dependent PR waits until the ticket it merges after has
  merged (`watch` prints `next …`), is brought over as a draft, gets one more
  fresh adversarial pass on the merged result, and only then goes ready. It
  gets one CI run and one bot review, on the diff that merges.
- After ready: one push per review round, and a flaky job is re-run with
  `gh run rerun --failed`, never with an empty commit.

Rejected: a job-start budget the orchestrator tracks and enforces. The limit was
raised to 840 a day the same morning; a count per PR in the report shows whether
the gate works, without a counter and a pause rule in the run.

## The adversarial review

**Changed again 2026-12-31.** The reviewer now judges code quality as well as
bugs, and repeats until a fresh one finds nothing serious; the two-round abort
below is gone. See `ship-design.md`, Steps 7 and 8.

**Replaced 2026-09-14.** Step 8 now spawns a fresh read-only Opus subagent with
the same prompt and findings schema; `ship/references/adversarial-review.md`
holds the invocation. The parse gate and the scope rule below carried over. The
codex design is kept as the record of what it replaced.

`codex exec` with `--output-schema`, `gpt-6-astra`, `model_reasoning_effort`
`xhigh`, read-only sandbox, approvals never, `--ephemeral`.

`codex exec review` has a purpose-built review prompt but **silently ignores
`--output-schema`** (`openai/codex#15451`), returning prose. Structured findings
are what let the orchestrator branch on severity, so the plain `exec` form wins
and the review prompt lives in the skill.

`xhigh` is a choice, not a lookup. OpenAI publishes no code-review effort
guidance; `xhigh` is the value `gpt-6-astra` itself uses for
`multi_agent_reasoning_effort`, one rung below `max`/`ultra` where cost climbs
with no published justification. Recalibrate against real findings.

**Never gate on the exit code.** `codex exec review --base <bad-ref>` printed
*"Review blocked… No diff was reviewed"* and exited 0. Gate on parsed,
schema-validated output.

Fallback: an Opus reviewer agent with the same prompt and schema, fired **only**
on a matched quota message in stderr. codex exits 1 for every runtime error, so
triggering on any non-zero exit would let a config typo silently downgrade every
review forever.

**A fix is applied only inside files the ticket's diff already touches.**
Anything else becomes a line in the PR body's `Follow-ups` section. `/spec-review`
returns `BLOCK` on any stray, and a correctness fix outside the ticket's scope
is a stray — so an unscoped reviewer would make the run strangle itself on its
own best findings. Two rounds, then abort, matching `/ship`'s existing
two-self-fix convention.

The CodeRabbit CLI is not used, despite being installed and working. The seat is
Free: **3 reviews per developer per hour**. A 3-ticket run with one re-review
each is 6 calls. It also buys a duplicate, because GitHub CodeRabbit reviews
every PR after push at no cost and no limit.

## After the PR opens

**Moved into `/ship` step 12 on 2026-09-14.** The reasoning below still holds;
only the owner changed, so a lone `/ship` run no longer leaves a PR no bot
looked at. One fact added since: the `CodeRabbit` check reads `pass` for a
rate-limited review too — klaylab/klay#789 and #794 show `Review rate limited`
with no review posted — so the wait reads the description, not the state.

**CodeRabbit does not review a draft PR.** Observed on klaylab/klay#727:
`Review skipped: draft pull request`. Since `/ship` terminates at a draft, the
post-PR review net does not exist unless something promotes it. So a ticket that
reaches the end with no abort is **marked ready**, and only then does the
CodeRabbit pass run. An aborted ticket's PR stays a draft — there is no reason to
ping review on a run that stopped.

Setting `auto_review.drafts: true` in `.coderabbit.yaml` would have worked too.
Promoting was chosen because a finished ticket genuinely is ready for a reviewer,
and because the repo's CodeRabbit config is deliberately narrow (ADR-030
decision 10) — widening what it reviews is a change to a decision that was made
on measurements.

CI is a consistent 9–10 minutes; CodeRabbit adds roughly 5. The orchestrator
waits, which is nearly free because it overlaps the next ticket, and fixes both.

`/address-review` splits into two phases only because it needs a real SHA before
it can reply, and that SHA requires a human push. An orchestrator that pushes
its own fix commit has the SHA, so both halves run in one pass. Its default
auto-resolve for `FIX`/`OUTDATED` is overridden to never — CodeRabbit closes its
own threads on re-review, and a thread resolved before the user reads it hides
what was flagged.

Flake guard: the same test failing twice with different error text stops the
loop instead of being fixed a third time.

Note what CodeRabbit does *not* cover here. `.coderabbit.yaml` points its
knowledge base at `.claude/skills/fe-test/RULES.md`, which permits exactly two
findings, both meaning *delete this test file*, and ends with an explicit gag
list. Per ADR-030 decision 10 that muzzle is deliberate. It still leaves 1–3
inline threads per PR on non-test code, with a parseable severity line, but it
is a thin net by design — which is why the adversarial pass exists before the PR
rather than after it.

## Human contact

**A blocking spec question parks its ticket and the run continues.** Answering
it from precedence rules is refused: `/ship`'s gate exists because a conflict
found there costs one question, while the same conflict found at PR time costs
a re-implementation, a re-shoot and a body rewrite. A guessed answer converts
the cheap failure into the expensive one, silently.

A parked session can be resumed with its context intact, so parking costs one
round trip rather than a re-run.

**The alarm fires only when no session can progress** — every live session is
parked on a question. That is the only state where the user's answer is the sole
thing between the machine and more work. Waking them for a question two other
sessions are working around trains them to ignore it.

`~/.claude/bin/wake-me` plays an escalating C-major bell arpeggio, ramping
−16 dB → 0 dB over 25 s, and force-unmutes Windows first. The unmute is the
load-bearing half: the reported "notifications are too quiet" turned out to be a
muted default output device, not a loudness problem. Pushover was considered and
declined — local audio works, and it would send question text to a third party.

**Spawned sessions run with hooks off.** A background session fires hooks like any other. Probed on the Windows machine with a logging hook in place of the user's: a `--bg` session that asked a question fired `PermissionRequest` and `Notification` (`permission_prompt`); one that finished its turn fired `Stop`, then `Notification` (`idle_prompt`) 60 s later; each fired `SessionEnd` when stopped. The user's settings on that machine hook all four events, so each spawned session can trigger them on its own, outside this rule (#49). Whether a given hook sounds was not observed: the probes excluded the user's settings so that nothing could.

So `/ship-epic` spawns with `--settings '{"disableAllHooks":true,"agentPushNotifEnabled":false}'`. With `disableAllHooks` the same probes logged nothing, and `claude agents --json` still reported the waiting one as `waiting` / `input needed`, so this rule still sees every parked session. Every probe also ran with `agentPushNotifEnabled` off, which the user's settings turn on. `/ship` step 0 cannot carry the opt-out: a `settings.local.json` written into the folder a session started in took effect mid-session, but one written into a worktree it had already entered was never read (probes `wt` and `wt2`). Two narrower switches were measured and not adopted. An empty per-event hooks list removed nothing, because hooks merge across settings scopes. `--setting-sources` without `user` silences the user's hooks, but it also drops the user's permissions and user-scope plugins. The flag passed here under an allow rule for `claude`; whether the `auto` classifier passes it without one is unmeasured.

**A permission stall is not a question.** `waitingFor: "permission prompt"` means
the allowlist is wrong, which is a config edit rather than a decision. The
session is killed, the ticket parked, and the exact denied command written to the
report. No alarm. Both first probe sessions sat in this state for three minutes
producing nothing, which is the failure mode this exists to catch.

**Under the `auto` permission mode there is no stall to detect.** The classifier
denies an unlisted command outright and the session either works around it or
stops and explains, so `waitingFor` never reaches `permission prompt` and abort 6
would never fire. Auto is also the only mode a run can use: the user's allowlist
is empty, so a child in `default` mode prompts on its first command. And an
auto-mode parent cannot spawn a child in another mode — both
`--permission-mode default` and an equivalent `--settings` file were refused by
the classifier when tried.

So the abort signal is **a session that reached the end with no PR on its
branch**, with the stall watch kept for a repo whose own settings prompt. The
same probe run confirmed the two `waitingFor` values separate cleanly: an
`AskUserQuestion` stall reports `input needed`, a permission prompt reports
`permission prompt`, and `~/.claude/sessions/<pid>.json` holds both alongside
`kind`, which is `interactive` or `bg`.

Run completion notifies quietly, not with the chime.

Report at `~/.claude/orchestrate/<repo>/<epic>/<timestamp>.md`. Never inside the
repo: a report file in a worktree becomes a stray in the diff `/spec-review`
audits.

## Unattended runs (`--afk`)

**Decide if revertible, not "take the recommended option".** Issue #48 had the orchestrator take the recommended option on every residue question. The rule became narrower and wider at once: the orchestrator decides any question, recommended option or not, whose answer can be undone because nothing outside the unmerged branch has happened, and parks everything else. One exception, set by the user on the TRA-705 pilot: test data written to staging through the app's own screens and endpoints is the orchestrator's to allow, although KLAY's rows can only be reversed. A frontend change proves itself through the backend, and that is what staging is for. Touching a database directly still parks.

**Labelled, never impersonated.** Workers refuse an answer relayed by `SendMessage`: it arrives unasked, from another session, claiming to be the user. They accept one the command center prints as the output of their own `ask`. So the orchestrator answers through the same channel (`ship-ui.ts answer --as orchestrator`), the output carries `by: orchestrator` and `decision: D<n>`, and the spawn prompt says, before the run, that such an answer is binding. Nothing claims to be the user.

Probed with two background sessions spawned with the `--afk` rule in their prompt and a planted conflict (Windows, `--permission-mode auto`). In the first, the orchestrator picked the session's own recommended option; in the second, the other one (`50` over its recommended `25`). Both sessions took the answer without pushback, wrote the choice, named `decision: D<n>` in the commit message, and said the PR would stay a draft listing it under `Decided unattended`. The second said it had recommended the other option "but that was a close call with no rule behind it, so I did not override the answer".

**Unattended decisions never hold a PR.** Issue #48 kept any PR carrying a `D<n>` as a draft until the user accepted it. On the TRA-705 pilot the user overruled that: the point of an overnight run is a list of PRs ready for review in the morning, with the review bot already done. So a PR carrying unattended decisions goes to ready through `/ship` step 12 like any other, and lists them under `Decided unattended`; the user changes one afterwards through `D<n>: <answer>`.

**The wake lock watches a pid, not a shell.** `scripts/wake-lock.ts` holds `ES_CONTINUOUS | ES_SYSTEM_REQUIRED` in a PowerShell child and polls the `claude` process it found above itself; the lock goes when either ends. Measured on Windows: the holder process existed while the watched pid lived and was gone within one poll after it exited, and the ancestor walk found `claude.exe` through three Git Bash layers. Under `timeout` it found none, because the msys wrapper breaks the Windows parent chain. WSL, macOS and Linux paths are written and unmeasured.

## Aborts

Each parks one ticket and leaves a **draft PR carrying the reason**. `/ship`
opens drafts anyway, so this costs nothing, and it is the only artifact that
appears where the user already looks — a branch with no PR is invisible among 25
live worktrees.

Draft is therefore the abort signal. A ready PR passed every phase; a draft one
did not, and its body says which.

| # | Condition |
|---|---|
| 1 | Residue from the reconcile gate — parked, session resumable |
| 2 | Typecheck, lint or tests still failing after two self-fix attempts |
| 3 | `/spec-review` returns `BLOCK` |
| 4 | An assert `FAIL` that survives the expectation re-check |
| 5 | An adversarial `blocker` or `major` waiting on the user's answer |
| 6 | A permission stall — killed, denied command reported |

## Environment constraints

**Ports.** `frontend/apps/dashboard/vite.config.ts` hardcodes `port: 5173` with
no `strictPort`, so a second dev server does not fail — it silently takes 5174,
which backoffice already owns, and a third takes 5175. Silent drift is worse
than `EADDRINUSE` here, because the new origin is rejected by two allowlists.

**Auth0 origins are port-scoped** with no wildcard. `https://dev.klayworks.ai:5273`
through `:5275` were added to Allowed Callback URLs, Allowed Logout URLs, Allowed
Web Origins and Allowed Origins (CORS) on the `Klay Dashboard` SPA
(`I1Al0aRBbJQjoKqg9mefGzL0eq9CDpC8`). The same three still need adding to
`encore.app`'s `allow_origins_with_credentials`.

**Login is serialized, briefly.** Auth0 attack protection flags concurrent
logins from one IP. Only the `login.mjs` step holds the lock; dev servers,
browsers and the pixel work all run parallel. Do not dodge it by using the three
staging accounts — different roles render different affordances, so a pixel diff
taken as AP staff is not comparable to one taken as admin.

**Mutation stays out of the parallel path.** `--clip` writes permanent rows to
staging — financial data is never deleted, only reversed — and staging allows one
active migration per entity. Live verification stays conditional and single-file.

**The klay harness is disabled per worktree.** `klay-claude@klaylab` is enabled
in the checked-in `.claude/settings.json`, so a per-worktree
`.claude/settings.local.json` turns it off without affecting the team. Its own
source says why: `internal/state/feedback.go:192` documents unlocked
read-modify-write on one JSON file, where *"two PreToolUse hooks running
concurrently … can both load the same snapshot, and the later Save can clobber
the earlier append — losing a review obligation."* Worse, every `--bg` session is
top-level, so each fires its own `Stop` gate — a full `encore test ./...`,
`golangci-lint`, `go vet` and `turbo lint/test/typecheck` per session. It is all
inert today because `bin/klay-harness` is not built, but `hooks/lib/build-if-stale.sh`
builds it on SessionStart when source is newer. The orchestrator asserts the
harness is inert at startup rather than discovering it mid-run.

## Prerequisites

`/ship-epic` is not built until these land. They are independently useful.

- `vite.config.ts` — read `KLAY_DEV_PORT`, add `strictPort: true`
- `encore.app` — the three new origins
- `.claude/live-verification.md` — a frontend section naming the port variable
  and `frontend/packages/e2e/login.mjs`; `/verify-frontend`'s entire launch
  instruction is *"Launch the dev server … and get a browser-automation handle"*,
  with no auth or port knowledge anywhere
- `get-staging-token.mjs` — drop Puppeteer

Done: the Auth0 allowlist, and Resource Owner Password grant enabled on the SPA
client. `password-realm` was verified returning HTTP 200 with a token whose
`aud`, `iss`, `azp` and custom `https://klay.id/email` claim match the
Puppeteer-minted token exactly. ROPG is acceptable on this tenant because
production is a separate tenant (`docs/auth0-setup.md:143`), and because embedded
login already forgoes Auth0's hosted bot detection per ADR-001's RFC-007
amendment. Brute-force Protection and Breached Password Detection stay on.

## Resolved since

**The alarm needs no `Notification` hook.** `claude agents --json` already
carries `kind` (`interactive` or `bg`), `status` and `waitingFor` per session, so
the orchestrator polls the sessions it named and decides for itself. That is the
shape the alarm rule wanted anyway — it fires on a property of the whole run, not
of one notification — and a hook that fires per event could never compute it. The
payload question is therefore moot rather than answered.

**`waitingFor` separates the two dispositions.** Measured on this machine:
`input needed` for a session parked on `AskUserQuestion`, `permission prompt` for
one held at a permission prompt. See the auto-mode caveat under *Human contact*,
which is the case that changes abort 6.

**The orchestrator is no longer the only writer.** Measured on a six-ticket run (TRA-692). The orchestrator wrote the run's page by polling, and the page was wrong four ways: it went stale when the orchestrator hit its usage limit and again each time it was compacted; one failed batch write left it silently behind; tickets merged before it looked read as not started; and a session refused an answer the orchestrator relayed, asking the user to confirm it in person. A card the session raised itself had no such problem, because the click printed into the session that asked. So each session now reports its own steps and asks its own questions through the command center, and merge state is read from the host through `gh`. The state lives in a file rather than in the orchestrator's context, which is what lets a restarted orchestrator pick a run up.

## Open items

- Injecting the `@auth0/auth0-spa-js` cache entry to start a browser signed in,
  which would delete the login lock. Deliberately deferred: it is an SDK-internal
  storage format nothing in the repo touches, and it fails looking like "not
  logged in" rather than "format changed". Spike before ticketing.
- `frontend/apps/dashboard/.env` says the audience is `https://api.tradeos.io`;
  KLAY's `CLAUDE.md` says `https://api.klay.id`. The wire agrees with `.env`.
- Per-session entity scoping, against staging's one-active-migration-per-entity
  limit.

## Built

- `ship-epic/SKILL.md` — the epic driver.
- `GLOSSARY.md` — `takeable`, `wave` and `park` added to the delivery glossary.
- `setup-tz-skills/references/config-delivery.md` — a `### Parallel runs`
  subsection holding the keys this skill reads and `/ship` does not.
- Backend tickets: `Max sessions`, `Backend ports`, the test lock, migration
  reservations, and the build-on-main rule for a ticket blocked by this run's
  backend PR.

- `ship-epic/command-center/` — the page (`web/`), its server and session-side commands (`server/`, one released binary), the Windows toast and the Linux card, with `Status` and `Run context` added to the parallel-run keys.

Not built: the reordered `/ship` phase list. It is a change to `/ship`, and
`/ship-epic` delegates whatever order `/ship` holds, so the two land
independently.
