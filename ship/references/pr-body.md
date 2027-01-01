# Step 11: the PR body

**A refusal is one `Refused:` line**: the finding's claim word for word, then the reason in one clause. A refusal the reviewer of the PR never sees is the author's word closing its own finding. `Refused:` lines and `Considered, not proposed` lines go under the section `## Delivery` names for out-of-scope work, `Out of scope` when it names none.

**The proof is a pull request artifact named `Proof`, and the body links to it.** It holds every shot from step 10 and every clip, claim table and wire log from step 10b. A file on a local branch, in a worktree, or at a path in a report is no proof: the reviewer cannot open it, so the claim it backs reverts to your word.

Write `proof.md` beside the files it shows, then publish it:

```markdown
Tested at `<full head SHA>`.

## Screens

Asserted vs tokens: 2 elements × {color, font-size, line-height}, 6/6 pass. Not checked: hover.

**Exceptions panel, two open**

![Exceptions panel with two open rows](./shots/{state}.png)

## Live verification

**Resolving a row drops the count**

![](./clips/{flow}.mp4)

<details><summary>Wire log</summary>

…

</details>
```

```bash
gh pr-artifact publish <n> --name Proof --body-file proof.md --commit '' --attach ./shots/{state}.png --attach ./clips/{flow}.mp4
gh pr-artifact list <n> --json name,url --jq '.[] | select(.name == "Proof") | .url'
```

- **Read each file before you publish it.** A wire log carries tokens and cookies: cut them. An upload cannot be undone.
- **One `--attach` per file, by the path `proof.md` uses.** A path with no `--attach` stays a broken image. A clip stands alone in its paragraph, as above, to render as a player.
- **`--commit ''` keeps it listed.** An artifact tied to a commit drops out of the PR's default list at the next push, so the tested SHA goes in its first line instead.
- **Publishing `Proof` again replaces it** with a new version, so it always holds the whole set, never only the re-shot part.
- **Check the result.** The command prints `created` or `updated` with an empty last field. A reason there means some file did not upload: fix that file and publish again. Then read it back with `gh pr-artifact view <n> <number>`, and confirm no `./` path is left in it.

The body gets one line under the section `## Delivery` names for verification, `Test plan` when it names none: `Proof: [6 shots, 1 clip, wire log]({url})`, then any `FAIL`, `UNASSERTED` or `UNOBSERVED` state in words. A reviewer who never opens the artifact still has to see those.

**When `gh pr-artifact` is missing or refused** (`unknown command`, or an account without the preview), never install it yourself. Run the producing skill with its upload flag, put the media in the body, and name `gh extension install github/gh-pr-artifact` in the run's report.

**Aim for 300 words.** A longer body is one nobody reads, and an unread body fails at the only thing it is for. Two measured bodies came in at 1016 and 808 words and lost nothing at 335 and 300.

Plain words, too. The same rule as a question: name what changed and what a reader would see, not the reasoning that got there. The reasoning belongs in the commit messages, which is where a reviewer goes for it.

**Write it in CodeRabbit's shape.** Its summary is the one reviewers read to the end, because every line is a claim and none is an argument:

```markdown
## Summary

- **Fix:** bill exception amounts show the bill's currency, e.g. `IDR 14.500.000,00`
- **Change:** the exception count is gone from the panel header

## Changes

| Area | Files | What changed |
|---|---|---|
| **Exception copy** | `utils/bill-exception-copy.ts` | Returns text and money parts |
| **Panel** | `components/bill-exceptions-panel.tsx` | Takes a currency code; restyled to Figma |

## Merge risk

⚪ Minimal: styling and one new prop, both hosts pass it.

## Test plan

- [x] Bills suite green, typecheck and lint clean
- [x] Proof: [6 shots, 1 clip, wire log](https://github.com/acme/web/pull/34/artifacts/1)
```

- `Summary`: one line per bullet, labelled `**Fix:**`, `**Feature:**` or `**Change:**`, saying what a user sees. No file names, token names or pixel values — those are the diff's job.
- `Changes`: one row per area, one sentence per row. Skip it when one file moved.
- `Merge risk`: one of `⚪ Minimal`, `🔵 Low`, `🟡 Moderate`, `🔴 High`, and one sentence naming what could break. Rate by what a user loses if it is wrong.

The sections `## Delivery` names win over this example where the two differ.
