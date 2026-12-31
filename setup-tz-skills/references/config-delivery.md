# Template: `.claude/delivery.md`

Read by `ship`, and by `ship-epic` for the parallel-run keys at the end. It is a file of its own because a backend-only repo has no frontend design map to append to. An older install appended this section to `.claude/fe-design-map.md`; when that section exists and `delivery.md` does not, offer to move it, and write the new ignore line first.

Write only the tracks the repo has. A frontend-only repo drops every `(BE)` key; a backend-only repo drops the frontend proof keys — visual verification, smoke, screenshots, design assertion, token file.

## Detect

Ask for nothing the repo states.

```bash
git ls-files | grep -iE 'tailwind.*\.css$|tokens?\.css$|theme\.css$'
ls .claude/skills/
```

The first finds the token file a colour assertion resolves against. The second finds the repo-scoped skills the phases delegate to: a screenshot skill and a test-policy skill matter most, and a visual-verification skill and an app-launch skill fill the two phases that run the real app.

For the backend track, look for the service root and its migration directories, the backend CI workflow's check and test commands, and a linter config. A linter config that CI never runs still earns the `Lint (BE)` key — scoped to new code, so the old findings stay out of the ticket. Ask which live target the host supports: `preview` needs per-PR preview environments switched on and their secrets set; `local` needs nothing but the machine.

For the typecheck command, read the monorepo task runner's config and then the app's own `package.json`. **An app that declares no `typecheck` script usually typechecks through `build`** — a `tsc -b && <bundler> build` is the same compile, and naming the absent task instead produces a phase that silently passes.

## Name skills, not commands

Every key whose phase carries judgment names a **skill**. A command in that slot forces `ship` to learn which states earn a screenshot and which seam a test belongs to — knowledge that already lives in the repo's own skills, and the reason the driver stays portable.

A key with no value at all is correct when the repo has no such phase. `ship` reports that phase `SKIPPED` rather than inventing one.

## Environment traps earn their place by having cost time

This subsection is the one place a machine-specific gotcha belongs: the driver ships from tz-skills and carries none. Write only traps someone has actually hit — a browser automation that fails on this OS, a CLI that aborts silently, a route that redirects for the wrong role. A speculative trap costs every delegate's attention for a failure that never happens.

**Never write a credential here.** Name the gitignored file that holds it.

---

```markdown
## Delivery

Consumed by `/tz-skills:ship`. Each key names the project's half of one phase; a phase
whose key is absent reports `SKIPPED`.

- **Tracks:** frontend {{paths}}; backend {{paths}}.
- **Worktree root:** {{path}}. Step 0 copies every gitignored file
  `.claude/.gitignore` or `.worktreeinclude` names that exists in the main
  checkout, then installs dependencies.
- **Per-worktree opt-outs:** {{hooks or plugins}}, disabled in the worktree's own
  `settings.local.json`. A repo-wide hook fires once per top-level session.
- **Typecheck:** {{command}}, run from {{dir}}.
- **Lint:** {{command}}. Run locally, because CI runs it and a slip found there
  costs a full CI round trip.
- **Tests:** {{skill}}. It owns which seam a test belongs to and what it may
  assert; take its judgment over the driver's.
- **Local CI gate:** {{the commands CI runs on a PR, with the same diff range}},
  plus any check CI skips. Blocks `gh pr ready` and every push to a ready PR.
- **Visual verification:** {{skill}}. Diffs the running app against the design
  and exercises its interactions. It edits code, so it runs before any review.
- **Smoke:** {{skill}}. Boots the app, loads the changed route, reads the
  console.
- **Adversarial review:** {{reviewer}}. Judges code quality and bugs with
  `/tz-skills:ship` step 8's brief. Gate on its parsed findings, never on its
  exit code.
- **Screenshots:** {{skill}}.
- **Design assertion:** {{skill and mode}}.
- **Live verification:** {{skill and mode}}. Runs only when a ticket's
  acceptance turns on what the server sends; every other ticket reports
  `SKIPPED`.
- **Verification bundle:** {{branch pattern}}, {{directory}}. A recording's
  video, wire log and decisive frame are committed there, never to the PR
  branch.
- **Token file:** {{path}}. A browser reports colour as `oklch(…)`, so assert
  token identity against this file rather than the hex a design names.
- **PR body sections:** {{headings, in order}} — {{required ones}} required,
  at most {{n}} sections, at most {{n}} tables, {{other caps}}. `/tz-skills:ship` step 11
  writes them in CodeRabbit's shape: `Summary`, `Changes`, `Merge risk`.
- **PR body write path:** {{command}}, then read the body back and confirm it
  changed.
- **Spec-review BLOCK:** {{strict | lenient}}. `strict` aborts on any `BLOCK`.
  `lenient` lets step 9 delete stray-only findings and re-run once; a `MISSING`
  criterion still aborts. Absent reads as `strict`.
- **Backend URL override:** {{env var}} — points the frontend dev server at the
  backend a ticket was proven against.
- **Typecheck (BE):** {{command}}, run from {{dir}}.
- **Lint (BE):** {{command, limited to code new since the base branch}}.
- **Tests (BE):** {{where a test sits}}. Run {{command scoped to a package}} for
  the packages the diff touches; CI runs the whole suite.
- **Live verification (BE):** {{skill}}. Drives the changed endpoints and asserts
  persisted state; it edits code, so it runs before any review.
- **Live target (BE):** {{preview | local}}.
  - preview: {{URL pattern, with the PR number}}; ready when the check
    {{check name}} reads `success` on the head SHA.
  - local: start {{command, with namespace and port}}; seed {{command}}; ports
    {{default}}.
- **Migrations (BE):** {{directories}}, numbered {{pattern}}.

### Environment traps

Tell each delegate the ones its phase can hit.

- {{trap}}

### Parallel runs

Read by `/tz-skills:ship-epic` only. A key with no value makes the run serial rather than
guessing.

- **Max sessions:** {{n}} — set by the machine's memory, not its cores.
- **Backend ports:** {{range}} — one per backend session on a `local` target.
- **Dev server ports:** {{env var}}, {{range}} — one port per session. A dev
  server that does not fail on a taken port silently takes the next one, and the
  new origin is rejected by whatever allowlists name the old one.
- **Serialized steps:** {{step}}, lock at {{path}}. Only this step holds the
  lock; everything around it runs parallel.
- **Opt-out check:** {{command}} that proves the per-worktree opt-outs above are
  inert before the first session is spawned.
- **Concurrency pin:** {{flag}} — the task runner's default stacks test workers
  until timing-sensitive tests fail on load alone.
- **Alarm:** {{command}}. Run only when no session can progress.
- **Ask:** {{command}} — a session runs it to put its own question on screen,
  and it blocks until the answer. `ship-epic/command-center/` does this on any
  machine with Bun: link or copy the folder to `~/.claude/ship-ui/` and name
  `bun ~/.claude/ship-ui/ship-ui.ts ask --ticket <ticket> --card <json>`.
- **Status:** {{command}} — `bun ~/.claude/ship-ui/ship-ui.ts status …`. A
  session runs it at each step and when it stops. Naming it turns the command
  center on.
- **Run context:** {{command}} — `bun ~/.claude/ship-ui/ship-ui.ts run --file
  <json>`, once, before the first spawn.
- **Finding:** {{command}} — `bun ~/.claude/ship-ui/ship-ui.ts finding …`. Run
  after every judge, once per finding and again when its outcome changes.
  `/tz-skills:ship-epic --afk` requires it.
- **Ready gate:** hold — every PR stays a draft until the orchestrator marks it
  ready. Only for a repo whose CI and review bot skip drafts.
- **Shared files:** {{file}} → {{index plus one file per ticket}}.
- **Push stagger:** {{starts per minute}}, about {{n}} jobs per push.
- **CI starts:** {{command that counts CI job starts per PR}}.
```
