# t3-question-marker

One shape for every question an agent asks you: a Q-number, context that shows every option, lettered options and a ✨ recommendation. In T3 Code each question is a rendered card, and the agent's question picker (AskUserQuestion in Claude Code) collects your picks, which also marks the thread as waiting. A hook blocks an ask that breaks the shape.

## Install

At the prompt of a Claude Code session:

```
/plugin install t3-question-marker --marketplace teszerrakt/tz-skills
```

## Requirements

- `bun` on `PATH`.
- `notify-send` and `xdg-open` for the desktop notification (Linux). Without them the hooks still mark titles.
- T3 Code, which sets `T3CODE_THREAD_ID` in the threads it hosts. The hook reads the title with `$T3CODE_CLI_PATH` (fallback `~/.t3/bin/t3`).

Outside T3 Code the hook does nothing.

## How it works

- **The `question-marker` skill** sets the shape and where it goes: cards plus the question picker in T3 Code; Markdown plus the picker in a terminal, with the card as a PNG in kitty or Ghostty (via show-media) and as a file path elsewhere. `skills/question-marker/scripts/annotate.ts` builds an annotated image for a question that turns on something visible (crops, outlines, dashed "not drawn" boxes, badges, titled panels, text boxes, stacks, and a coordinate grid for drafts); it installs `sharp` beside itself on its first run.
- **The PreToolUse hook on AskUserQuestion** (`hooks/ask.ts`, Claude Code only) reads the turn and blocks the ask, saying what to fix, when: a question has no `Q<n>` number; an option is not lettered `A — …`; not exactly one option is marked `(Recommended)`; in T3, a `Q<n>` has no `html_render` card titled `Q<n>` this turn; or a card or the reply holds a JSON object with two or more fields on one line.
- **The UserPromptSubmit hook** (`hooks/prompt.ts`) asks the agent to open each reply with a sentence the notification can show, in a thread with no parent.
- **`hooks/title-mark.ts`** keeps the `❓ ` title mark (`contextFor`, `decide`) for an Antigravity adapter, whose question tool T3 may not mark as waiting. The plugin's own hooks never use it. `hooks/transcript.ts` is the one transcript reader the hooks share.
- **Notifications.** A turn that ends sends a desktop notification (`notify-send`): `✓ <thread>` with the reply's first sentence, cut to 100 characters. Turns T3 Code starts by itself stay quiet unless the reply's first line says a PR is ready for review. A worker thread (one with a parent thread) never notifies. Its "Open thread" button opens `t3code://threads/<environment>/<thread>`.

The hooks allow the turn silently if anything they need is missing, fails or takes over 10 seconds.

## Develop

```
bun test plugins/t3-question-marker
```
