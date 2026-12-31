---
name: figma-map
description: Turn a Figma section of flows into a published design map — pages, the components on each, their sub-components, behaviour, states and variants, cropped images, reuse badges with GitHub links, and a link back to every Figma node. Re-runs are incremental, so a design still being edited only costs what changed. Use when the user gives a figma.com section or page URL and wants it summarised, mapped, documented or turned into a design doc, or wants a map refreshed after the designer changed the file, or wants review comments on a published map addressed.
---

# Figma map

Reads a Figma section without dumping it into context, and publishes one design-map artifact that reads top to bottom: each page, one component at a time with its parts nested under it, then the components several pages share, then the Decision list and the Question list. A question is a card with a picture of every place it comes from, under Open / Answered / All tabs and a filter by who answers. Every item has a code (`P1.2`, `S3`, `D1`, `Q4`), a card per variant (crop beside Interaction, Copy and Notes), and a Reviewed checkbox and comment button that the whole team sees. The contents rail stays pinned on wide screens, where the reader can fold it away, and becomes a sticky bar on phones. It owns the harvest, the merge of near-identical screens, the crops and the page. It does not decide API contracts, tickets or estimates. `/tz-skills:fe-design-map` owns those and can start from this map's fact base.

## Why it is shaped this way

- **Text before pictures.** A script reads each screen's text, annotations, prototype links and component variants as compact JSON, as a delta against its flow's first screen. Copy read off pixels picks up typos.
- **Small pictures, on a budget.** Layer names usually say what a box is. When a designer left them generic ("Container", every card named "Audit Trail"), one 800px screenshot per layout names the parts. Nothing else is looked at.
- **No result is typed twice.** A `use_figma` result is already in the session transcript. `scripts/save-result.ts` copies it to the fact base, and `scripts/shots.ts` downloads a `get_screenshot` image the same way, so the agent never writes JSON or an image URL out again.
- **Harvesters start small.** The harvest runs in `tz-skills:figma-map-harvester`, which carries only Bash, Read, Write and the two Figma tools. A general-purpose subagent carries every tool's definition, about 30k tokens more, before it reads a screen.
- **Each fact enters a harvester once.** One dump call reads up to 15 screens across flows and returns each flow's shell once; `merge.ts` prints the digest a section is written from; `components.ts` prints the component index once, instead of folder listings.
- **Never `get_design_context` on a whole screen.** On a full-size screen it returns only the node tree. Use it on one component's node, and only when a sub-component stays unclear.
- **Images never enter context.** A crop is `get_screenshot` on the component's own node, downloaded to disk and published as a file beside the page.
- **Shared components are named once, before the harvest.** Subagents that name them independently give one panel three names. The orchestrator names them up front and writes the Shared section alone.

## Config

Read `.claude/fe-design-map.md` in the repo root. In a git worktree that has none, read it from the main checkout: the first `worktree` line of `git worktree list --porcelain`.

- `## Sources` → the UI package path and the app-local component paths that reuse verdicts search, in that order, and the API contract (an RFC path) if it names one.
- `## figma-map` → `GitHub blob base` (for example `https://github.com/<org>/<repo>/blob`) and, optionally, `Fact base root`.

A missing `## figma-map` section: detect the GitHub remote with `git remote get-url origin`, propose the section, and write it back once the user agrees. A missing file: offer `/tz-skills:setup-tz-skills`, then carry on with what the repo shows.

## Scripts

All run with Bun from this skill's base directory. Each file's header gives its full usage.

| Script | Does |
|---|---|
| `scripts/figma.ts` | Prints a Figma-side script (`inventory`, `dump`, `locate`, `candidates`, `outline`, `boxes`) ready to paste: arguments checked, compiled and minified. Paste its output verbatim as `use_figma`'s `code`. `--tag <tag>` marks the call for `save-result.ts`; `dump --fb <fb> --flows <slugs> --part <n>` plans whole flows into calls and tags them itself. |
| `scripts/save-result.ts` | Copies the newest result tagged `<tag>` from the session transcript to a file. `--dump <fb>` splits a dump call into `raw/<flow>.json` per flow. |
| `scripts/merge.ts` | Expands each flow's dump into per-screen records and layout groups, and prints the digest a section is written from. |
| `scripts/shots.ts` | Downloads `get_screenshot` images from the session transcript by node id, and records each one's node beside it. Runs outside the sandbox. |
| `scripts/components.ts` | Prints the component index reuse verdicts are searched in: each component file and what it exports. |
| `scripts/assemble.ts` | Joins the banner, the sections, the Shared section and the lists into `design-map.md`, renumbering every `[n]`. |
| `scripts/render.ts` | Renders `design-map.md` to the page the Artifact tool publishes, numbering every item. Exits 1 on any warning. |

If `save-result.ts` cannot find a result, write that one result to its file by hand and say so in the reply.

## Fact base

`~/.claude/figma-map/<repo>/<slug>/`, where `<slug>` is the section's name in kebab case:

```
meta.json             file key, section id, page id, pinned SHA, artifact URL, ui-sdk version, run dates
ui-sdk/package/       the extracted @ui-sdk/web package; its browser/ ships beside the page
flows.json            inventory: flows → screens (scripts/figma/inventory.ts)
candidates.json       containers that repeat across flows (scripts/figma/candidates.ts)
shared-names.json     the orchestrator's name for each shared candidate, or for one shape of it
signatures/<flow>.json one hash per screen, for incremental runs
runs.json             one entry per run: date, changed, added, removed, tokens
raw/<flow>.json       a flow's dump, as returned
frames/<id>.json      full per-screen records, rebuilt by merge.ts
merge/<flow>.json     layout groups, their states, and same-content pairs
merge/<flow>.md       the digest the harvester writes the section from
locate/<flow>.json    node ids located in screens that share another screen's layout
img/crops/*.png       crops, prefixed with the flow's slug
img/crops/*.node      the node each crop was cut from, written by shots.ts; render links it
sections/<flow>.md    one flow's pages, in the doc shape
banner.md             the page header; changed.md on a refresh
shared.md             the Shared components section
lists.md              the Decision and Question lists
boxes.json            where each marked node sits in its question's crop (scripts/figma/boxes.ts)
design-map.md         the assembled source
```

The rendered page, its copied crops and `design-map.files.json` go to `<scratch>/map/`, where `<scratch>` is this session's scratchpad directory (the Artifact tool publishes files only from there or the working directory). Every render rebuilds it.

It is always under `~/.claude`, even when the session runs under another config directory: the user switches Claude profiles mid-project, and every profile must find the same map. Never put it in a scratchpad, which a reboot clears. It lives on the machine that built the map; render stamps that host and `<repo>/<slug>` into the page, so a session on another machine knows where to look. Never push it, and never put its absolute path in the page. Refer to it by absolute path in briefs, so any worktree can read it.

## Steps

To address review comments on a published map, follow [references/comments.md](references/comments.md) instead of the steps below.

### 1. Open the file

Parse the URL: `figma.com/design/<fileKey>/<name>?node-id=<a>-<b>` gives the file key and node `<a>:<b>` (a `/branch/<branchKey>/` URL uses the branch key). Call `create_session` and pass its id on every Figma call. If the Figma MCP is not connected, say so and stop.

Every Figma call in this skill is read-only, and every script it pastes already follows the Plugin API rules, so skip loading the Figma `figma-use` skill: it is about writing to a file. Never write to the file.

Done when the session exists and the inventory call below resolves the node.

### 2. Inventory

Run `bun scripts/figma.ts inventory --args '{"section":"<node id>"}' --tag inventory`, paste it into `use_figma`, then `bun scripts/save-result.ts --tag inventory --out <fb>/flows.json`. Write the file key, section, page and `git rev-parse origin/main` (the pinned SHA) to `meta.json`.

The inventory places each screen (a frame at least 400px tall) under the label frames drawn above it. The outermost band names the flow; the bands and labels nested under it name the page (`Bill › 1 Approver`). A label with a row of screens between it and a screen does not name that screen. Labels that read like a sentence are copy, listed in `copyLabels`, and never name anything. A screen whose `page` is null is named from its content in the harvest. Screens with no label at all are grouped by row.

If `meta.json` already lists a run, this is a **refresh**. Print `bun scripts/figma.ts dump --fb <fb> --flows <every slug> --part 1 --sig-only`, paste it, run the save command its second line names (it writes `<fb>/sigs.json`), then run `bun scripts/merge.ts --changed <fb> <flow> <fb>/sigs.json` for each flow. A flow with no changed, added or removed screen is skipped in step 5.

Done when `flows.json` lists every screen in the section, each under one flow.

### 3. Pick the flows

Close the reply with a questions section: the flows as a numbered list with their screen count and a cost estimate (about 4k tokens per screen, plus about 0.6k per crop; expect about one crop per screen), and the question of which to run. On a refresh, list only the flows that changed, with what changed. Recommend all flows when the total is under about 60 screens, otherwise the flows a named ticket or the user's message points at. If the user has not given them, ask in the same section for grooming notes (decisions, questions and their answers) and the API contract; both are optional, and the map leaves out what it does not get.

Ask in the **questions section** shape (GLOSSARY.md).

Done when the user has answered. Do not start step 4 before.

### 4. Name the shared components

Run `candidates` over every chosen screen (`--args '{"screens":[{"id":"…","flow":"<slug>"}, …]}' --tag candidates`) and save it to `<fb>/candidates.json`. Each candidate is a layer name that repeats across two or more flows, whatever its children; a generic name ("Container") counts only with the same children. Its `shapes` split it by children and first text, so one name the designer reused for different cards ("Audit Trail" for the Trigger, Approval Gate and Outcome cards) comes back as one shape per card.

For each candidate, or each shape of it, decide whether the same code component would render it on every page it appears on. Page layout (a navigation bar, a page header, a column) is not a shared component. Name the ones that are, from the layer name and the shape's first text, or, when both are generic, from one `get_screenshot` of the shape's first node at `maxDimension: 800`. Design-system primitives (Button, Badge, Tabs, Input, Avatar) are never shared entries. Write `shared-names.json`: one `{ name, signature, shape }` per shared component, with `shape` the index in the candidate's `shapes`, or left out when every shape is that component. `merge.ts` marks each named node in the harvesters' digests. A component's anchor is its name in kebab case (`Approval Gate card` → `#approval-gate-card`).

Done when every candidate is named or dropped.

### 5. Harvest

Dispatch `tz-skills:figma-map-harvester` subagents in parallel, each with flows totalling about 30 screens. A flow is never split; a flow over about 40 screens gets a subagent of its own. If that agent type is missing, a general-purpose subagent with the same brief works and costs about 30k more. Each brief holds: this skill's base directory, the file key, the session id, the fact base path, its flow slugs, the repo root and its component paths from config, and the pinned SHA. Nothing else: the conversation is not a brief, and the screens, page labels and shared names are in the fact base.

Each subagent writes only its own flows' `raw/`, `frames/`, `merge/`, `signatures/`, `img/crops/` and `sections/` files, and returns what harvest.md asks for.

On a refresh, a subagent gets only the changed flows, the changed screen ids, and the flow's previous `sections/<flow>.md` to edit in place. It dumps each changed flow whole, so its records and signatures stay complete. A section that still has `#### States` or `#### Variants` tables predates the variant-row shape: the subagent rewrites it whole.

Done when every chosen flow has a `sections/<flow>.md` and a `merge/<flow>.md` digest.

### 6. Shared components, interactions and lists

You write these alone, in the shape [references/doc-shape.md](references/doc-shape.md) gives.

- **`shared.md`**, from `shared-names.json` and the subagents' reports: one `##` per shared component under `# Shared components`, its badge and reuse link, purpose, and its variant rows. Variants are listed only here; a page's part names the variant it uses. Where two flows' sections describe a shared component differently, re-read both flows' frame records, write one verdict, and edit the losing section to match.
- **Routes.** If the run has an API contract (the user's, or config `## Sources`), add to each Interaction bullet the route the contract gives for it (`Confirm & Import → POST /statement-uploads/:id/import`). A route the contract does not name is never written; a step with none is a Note when the contract should have one.
- **`lists.md`**: `# Decisions`, one table, only from the user's grooming notes; and `# Questions`, from the notes and from what this step leaves `{Open}`: one card each, showing every place in the design the question comes from. Read [references/questions.md](references/questions.md) before you write one. Keep the user's D/Q numbers and continue them for a new question. Leave out a list with nothing in it, and the file when both are empty.
- **Status tags** on rows, rules and headings: `{New}` and `{Revised}` against the previous run's sections on a refresh; `{Settled}`, `{Conflict}` and `{Open}` against the lists and the contract; `{Not drawn}` for a state they need that no frame shows. A drawing slip is a Note, never `{Conflict}` and never a Question ([doc-shape.md](references/doc-shape.md)).
- **Every cited code has a row.** A section that cites `T2` or `Q16` needs that row in `lists.md`; rows from a list the notes keep under another letter go in a table under `# Questions` with their own codes. When the notes do not hold a code's text, ask for it in the reply; if the user no longer has it, drop the citation and keep the statement.
- **CTA targets.** A link or email button whose target neither Figma nor the contract states becomes an `{Open}` Question.

Done when no component has variant rows in two places, every `[shared](#<anchor>)` has a heading, every route written is in the contract, and every cited list code has a row.

### 7. Assemble and render

Write `banner.md` (the header from [references/doc-shape.md](references/doc-shape.md)) and, on a refresh, `changed.md`. Then:

```bash
bun <base>/scripts/assemble.ts <fb>
bun <base>/scripts/render.ts <fb> <fb>/design-map.md <scratch>/map/design-map.html --file <file key> --gh <GitHub blob base>/<pinned SHA> --title "<section name>"
```

Append the run to `runs.json`, with each harvest subagent's `subagent_tokens` from the `<usage>` block of its Agent result, per subagent and in total, and the tokens per screen. Never use a subagent's own estimate: it runs about 40% low.

Done when both print no problem or warning. Render warns on an `[n]` with no Sources line, a crop missing from disk, a component, part or variant row with no crop unless it is `{Not drawn}`, one whose crop gives it no Figma link, a heading or row that links a whole screen, a cited list code with no row, a link to an anchor no heading has, two headings with one anchor, a bullet under a variant outside Interaction, Copy or Notes, an old `#### States` table, a list row without its code, an open question with no source or nobody to answer it, an answered one with no answer, and a mark `boxes.json` has no box for. Its page holds at phone width by construction: the rail stacks above the content and tables scroll in their own box. Each item's heading and Reviewed / Comment buttons ride in a sticky bar until the item ends, and a `METHOD /path` route gets a coloured method badge.

### 8. Check

- Every GitHub link resolves: `git cat-file -e <SHA>:<path>` for each linked path.
- Every crop is a non-empty PNG (`file img/crops/*.png`).
- Every heading and row links a component, not a screen (render warns otherwise): each crop was cut from a node id in a frame record, `candidates.json`, or a `locate` result the subagent reported.
- Open `design-map.html` in a browser at 1440px and 390px wide: every heading shows its crop, a part's bar stays pinned while you scroll through it, and each open question's marks sit on what they name.

Done when all four pass, or the reply names the one that could not run and why.

### 9. Publish

Read [references/publish.md](references/publish.md) and follow it.

Done when the user has the artifact link, or the rendered page.

## Reply

Close with: the artifact link, screens → pages → components → variant rows, the crops written, the rows tagged Conflict or Not drawn, the design issues the harvest found (typos, duplicate frames, inconsistent copy or formats) as one bullet each, and what the run cost against the step 3 estimate. Anything that needs the user goes in a questions section at the very end.

## Aborts

- No Figma MCP, or the node does not resolve: say which, and stop.
- A `use_figma` call errors twice on the same script: stop that flow, report the error, and carry on with the others.
- A crop download returns an empty file outside the sandbox too: keep the `[n]` link, skip the image, and say so.
