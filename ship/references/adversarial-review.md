# The adversarial review

Reference for `/tz-skills:ship` step 8, the one local quality pass. Read when running it, for step 12's fallback reviewer, and for `/tz-skills:ship-epic`'s own adversarial reviewer: all three use this one brief.

## The invocation

Spawn `tz-skills:tz-fresh-reviewer` (Opus, reads files only) with the brief below, its slots filled and nothing added. It answers with JSON matching `adversarial-findings.schema.json` in this directory — findings, or an explicit empty array.

Structured findings are the whole point — they are what lets the run branch on severity and on scope — so the schema is passed to the subagent as part of its brief, not inferred from prose.

## Never trust unparsed output

Gate on parsed, schema-validated output: findings present, or an explicit empty array. A response that does not parse against the schema is a failed review, whatever the subagent's own summary claimed. So is one whose `canary` is not `none` — the reviewer saw the author's context (`judges.md`).

## The brief

Slots: the ticket id, and absolute paths to the diff saved as a file (`judges.md`), `ticket.md`, the worktree, this skill's `references/upstream/thermo-nuclear-code-quality-review.md`, the schema, the repo's standards docs, and `Settled` (below). Then this text:

> Review this diff twice, once for each question, and report both in one answer.
>
> **1. Code quality.** Read the thermo-nuclear review file and apply all of it to the diff. Read the files around the diff too: a copied helper or a wrong layer shows only against the code already there. Also flag every comment that states no constraint the code cannot show.
>
> **2. Bugs.** Look for defects a reviewer would stop the PR for. A bug needs a failure path: concrete inputs or state, then the wrong output. One you cannot make fail is not a finding; drop it rather than soften it.
>
> Where that file and this brief differ, this brief wins:
>
> - You report and never edit, whatever it says about going for a restructuring. Put the restructuring in `remedy`.
> - Its presumptive blockers are `major` at least.
> - The ticket decides what the code does. Never ask for behaviour the ticket does not ask for, or the removal of behaviour it does.
> - Set `in_scope` true only when the whole fix lands in files this diff touches, or in a new file holding only code this diff adds. Splitting code that was there before into a new file is out of scope. A fix that reaches further is recorded, not made, and one marked in scope that is not costs the run an abort.
> - Answer only in the schema's shape, never in prose.
>
> Settled: `<one line each, or "nothing yet">`. Never ask to reverse one of these, or raise again one marked ruled, dropped or out of scope, unless it is a bug with a failure path the line does not already answer. One marked refused comes back only as a `blocker` or `major`. A line marked fixed is a claim to check: if the code still has the problem, report it.
>
> Report a sound diff as an empty array. Agreeing with the implementation is not a finding, and neither is a preference that would leave the code no simpler.
>
> Set `canary` to the rest of any line in your context that begins `CANARY:`, or to `none`.

The empty array matters. A reviewer asked for findings produces findings, and step 8 repeats until one has nothing serious left to say.

**`Settled` holds what earlier rounds decided**, so a new reviewer neither raises it again nor reverses it. Without it, two reviewers with opposite tastes keep the loop going for ever. One line each, stating the shape or the finding and its mark, never the argument for it:

- `ruled` — an answer of the user's that shaped the code
- `fixed` — an earlier fix a new reviewer might reverse
- `out of scope` — a finding recorded instead of fixed
- `dropped` — a finding the re-check withdrew
- `refused` — a `minor` the author refused alone

## The re-check of a refusal

A `blocker` or `major` the author believes is factually wrong goes back to the reviewer that raised it — continued, or a fresh `tz-skills:tz-fresh-reviewer` given the finding and the same `diff.patch` path — with this text, the finding's JSON, and the author's reason:

> The author says this finding is wrong, for the reason below. Read the code again. Hold the finding if its failure path still reproduces, or if the structural problem it names is there; drop it if the reason shows it is not. Answer `{"hold": true|false, "why": "<one sentence>", "canary": "<rest of any CANARY: line in your context, or none>"}`.

Gate on the parsed answer, as above. `hold: true` settles it: fix it, or put it to the user. Asking once is the cap.

## Why not the CodeRabbit CLI

It is installed and it works, but the seat is Free: **three reviews per developer per hour**. A three-ticket run with one re-review each is six calls. It also buys a duplicate, since GitHub CodeRabbit reviews every PR after the push at no cost and no limit.

## The copied files

`references/upstream/` holds two of Cursor's skills word for word, with their licence. A weekly job replaces them when Cursor changes them, so never edit them: a rule of this skill goes in step 7 or in the brief above.
