---
name: question-marker
description: How to ask the user anything — Q-numbered questions, each with context for every option and a recommendation, shown as cards in T3 Code, then the agent's question picker to collect the picks. Use whenever you are about to ask the user a question, offer a choice, request a decision or confirmation, or end a reply waiting on their input.
---

# Asking the user

This skill is the only home for how a question looks. The **question picker** is the agent's built-in tool for asking with clickable options: AskUserQuestion in Claude Code, its counterpart in other agents. A rule elsewhere that sets another shape (a closing `❓` section, `➡️`, bullet options) yields to it.

## One question

```
Q7 — <the question, under 15 words>

Context: whatever makes the choice clear — a table, JSON, a diff,
  an annotated image, a mockup, HTML. Show what EVERY option would
  look like, not only the recommended one.

Options
A — <the choice>: what the reader gets
B — <the choice>: what the reader gets
C — <the choice>: what the reader gets

✨ Recommendation: A — <why>. If it's close, say so.
```

- Number across the whole thread: a later round continues at the next number, so an earlier answer can be named and revised.
- 2–4 options, lettered. At most four questions a round; the rest wait.
- JSON is pretty-printed, one field per line, in a diff too.
- A Figma frame is shown as an image with its link.
- Plain words in the question line; field names and file paths belong in the context.

## Where it goes

**T3 Code** (`html_render` is available): one card per question, rendered with `html_render` and titled `Q7 — <question>`. The card holds the whole question: question, context, options, recommendation. Give theme variables a fallback (`var(--card, #1e1e2e)`) so the same file reads outside T3. After the reply's text, open the question picker with one entry per card: the question as `Q7 — …`, options labelled `A — …` in card order, the recommended one marked `(Recommended)`. It only collects picks; the user asks back through its free-text answer. Write nothing that repeats a card.

**A terminal:** the same shape as Markdown at the end of the reply, then the question picker. When a picture carries the point, write the card as an HTML file, then:

- kitty or Ghostty outside tmux (`$KITTY_WINDOW_ID` or `$TERM_PROGRAM=ghostty`, no `$TMUX`): save it as a PNG (`npx playwright screenshot --full-page file://<card>.html <card>.png`) and show it with show-media.
- anywhere else: give the HTML file's absolute path.

**No question picker** (a subagent, a `-p` run): the same Markdown shape closes the reply.

Before the picker, call `PushNotification` where the agent has it, with the first question (under 200 characters); it reaches the phone when Remote Control is connected.

## Show what it turns on

When a question turns on something visible (a Figma frame, a screen, a component state, a before/after, a date picker rule), put an image in its context:

- The crop of the frame, the part that matters outlined, a short label on the outline.
- Panels titled A, B, C, one per option or source, with the competing rule written beside them.
- A dashed outline for a thing Figma does not draw.
- A diagram of boxes when no frame exists.

Build it from this skill's base directory with `bun scripts/annotate.ts <spec.json> <out.png>`; the script's header gives the spec. Render a draft with `"grid": true` on each image and read every box off the labelled grid, then render without it. Read the PNG yourself before you show it: each label legible, each outline on its part. In a card, use its absolute path as the `<img>` source (`html_preview` inlines it); in a terminal, show it as above.

When nothing visual is at stake, text alone is right.
