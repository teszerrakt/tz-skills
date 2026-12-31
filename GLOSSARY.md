# tz-skills

Personal Claude Code skills. This file is the glossary: one word per concept, across every skill in the repo. It holds no procedure and no implementation detail.

## Language

### Shared

**Fact base**:
The machine-local directory that holds every fact a skill harvested. Never pushed to a remote.
_Avoid_: cache, scratch dir, workspace

**Gate ledger**:
A file of runnable checks, written before the work starts, that decides whether the work is done. A ticked box with no evidence is unmet.
_Avoid_: checklist, definition of done

**Questions section**:
The one shape a skill uses to ask a human anything, set by the `question-marker` skill (t3-question-marker plugin); follow that skill when it is installed. Without it: per question, `Q<n> — <question>`, context showing every source that disagrees and every option, lettered options `A — …` one per line, and `✨ Recommendation: <letter> — <why>`; at most four; then the agent's question picker, where it has one, or else the questions close the reply with nothing after them. No review vocabulary.

**Options are not a table.** A terminal renders `<br>` literally, so a table cell cannot hold one option per line. Context may be a table.

Four ways a question goes unread, all measured rather than assumed: written as prose, written as a data structure, placed where the reader is not looking, or padded past a glance. Where the reader looks is the end: a chat client leaves a long reply scrolled to its last line, and the reader wants the context before the ask, so a section at the top scrolls away unanswered and one in the middle reads as part of the explanation. A fifth wastes the reader instead: asking without recommending, which offloads the asker's own judgment. Never write an empty one; when nothing needs the reader, end with one line saying so.
_Avoid_: questions table, open questions section, clarifications, blockers list

**Build ticket**:
A tracker issue that one coding session implements.
_Avoid_: task, story, work item

**Map ticket**:
A child issue of a wayfinder map that resolves one decision or one harvest.
_Avoid_: research ticket, spike

### Delivery

**Phase**:
One step of a driven run, owned by the skill that already holds its judgment. The driver contributes the brief and the gate, never the judgment.
_Avoid_: stage, step, task

**Brief**:
The explicit inputs a delegate is given. Inherited conversation history is never a brief.
_Avoid_: prompt, context, instructions

**Residue**:
The conflicts between a ticket, a design and the code that documented precedence does not settle. The only conflicts a run asks a human about.
_Avoid_: open questions, blockers, ambiguities

**Reconcile gate**:
The point before implementation where a run stops until the residue is answered. Distinct from a gate ledger, which decides whether finished work is done.
_Avoid_: checkpoint, approval, sign-off

**Track**:
The half of the stack a ticket touches — frontend, backend, or both — picked from the paths its plan names. A track decides a run's proof, never its other phases.
_Avoid_: mode, flavour, side

**Live target**:
The backend a run's live proof talks to: the host's per-PR preview, or a local server in an infra namespace of its own. Set per repo, never switched mid-run.
_Avoid_: environment, staging, sandbox

**Takeable**:
A ticket a run may start now: unstarted, every blocker complete or a backend ticket the same run took to a ready PR, no open PR naming it, and carrying the agent label. The label is a veto, never a trigger — it does not discriminate between a ticket that is ready and one already finished.
_Avoid_: ready, eligible, unblocked, actionable

**Wave**:
A set of tickets an epic body declares can run together. The **backbone** wave invents the shared files and runs serial; a **consumer** wave adds inside its own folders and runs in parallel. An epic that declares no waves runs serial.
_Avoid_: batch, group, tranche, layer

**Park**:
To stop one ticket on a question or a broken allowlist and let the rest of the run continue. A parked session resumes with its context intact, so it costs one round trip rather than a re-run.
_Avoid_: pause, block, defer, hold

**Passed on**:
A question the user left for the role that owns its answer, by picking "Ask stakeholder". It stays open and its ticket stays parked, until the user picks what that person said.
_Avoid_: delegated, escalated, deferred

**Unattended decision**:
An answer the orchestrator gives a session's question under `--afk`, numbered `D<n>` per run. Allowed only where the answer can be reverted: nothing outside the unmerged branch has happened. It is labelled as the orchestrator's own, never relayed as the user's, and the user accepts or changes each one afterwards.
_Avoid_: auto-answer, default, assumed answer

**Wake lock**:
A hold that keeps the machine awake, never the display, for as long as the orchestrator runs. It ends when the orchestrator's process does.
_Avoid_: keep-awake, caffeinate, no-sleep

**Toast**:
A card the command center puts on the user's desktop for one question or one ticket event. It can be answered or dismissed there, unless the question has sources, which only the page has room for; the page holds the same question. Off for an `--afk` run until the user turns it on.
_Avoid_: notification, pop-up, alert (a push notification is the one quiet message at the end of an `--afk` run)

**Unasserted**:
A state that was screenshotted with no assertion spec. A third outcome beside pass and fail, never reported as either.
_Avoid_: untested, skipped, n/a

### Review

**Contract**:
The single ticket a diff is judged against. Its comments extend it. A design doc, an ADR, and an RFC never extend it.
_Avoid_: spec, requirements, ticket scope

**Ledger row**:
One requirement of the contract, carrying the ticket text it quotes. The unit a review reports on.
_Avoid_: acceptance criterion, AC, requirement

**Prohibition row**:
A ledger row that states what the diff must not do.
_Avoid_: negative requirement, non-goal

**Anchor**:
A `file:line` inside the reviewed diff that proves a ledger row is met. A line the diff did not touch is not an anchor.
_Avoid_: evidence, reference, proof

**Stray**:
A change the contract does not ask for and nothing defends. It blocks.
_Avoid_: scope creep, extra work, drive-by

**Other-ticket stray**:
A stray whose scope belongs to a different ticket, named. It blocks like any other stray.
_Avoid_: cross-ticket work, mixed PR

**Implied**:
A change the contract does not ask for, that a named ADR, RFC, or design-doc line requires. It does not block.
_Avoid_: necessary change, incidental

**Ambiguous**:
A change the contract does not ask for, where one ticket line has two quoted readings and the change satisfies one. The ticket is the defect. It does not block.
_Avoid_: unclear ticket, judgement call, grey area

**Declared deferral**:
A statement in a PR body or commit that names which ledger row is postponed and which ticket takes it. Nothing else defers a row.
_Avoid_: partial, WIP, follow-up

**Verdict**:
The single outcome of a review: `BLOCK`, `PASS_WITH_NOTES`, `PASS`, or `NO_CONTRACT` — and, in driven mode only, `NEEDS_ROWS`.
_Avoid_: score, grade, status

### Design map

**Crop**:
A picture of one Figma node, published as a file beside a design map. Every component, part and variant row Figma draws has one, including a page's use of a shared component; only a state Figma never drew goes without.
_Avoid_: screenshot, image, preview

**Figma slip**:
A drawing mistake that does not change what gets built: a typo, or sample data that contradicts its own label. Reported as a note with what to build, never as a conflict or a question.
_Avoid_: conflict, design bug, inconsistency

**Conflict**:
A place where Figma disagrees with grooming, the contract or another frame, so what gets built depends on the answer.
_Avoid_: mismatch, discrepancy

### Authoring

**Reference**:
A file a skill points to and reads only on the branch that needs it: one track, one flag, one step. What every run needs stays in the skill itself.
_Avoid_: playbook, appendix, sub-skill

**Eval case**:
A prompt a user might type, plus the graders that score what a skill did with it. It proves a behaviour holds across runs, not that the skill's text reads well.
_Avoid_: test, scenario, benchmark

**Affected skill**:
A skill that names a changed skill, agent or file, directly or through another skill. A change runs the eval cases of every affected skill, not only its own.
_Avoid_: dependent, downstream, related skill
