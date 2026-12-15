// The `❓ ` title mark, for an agent whose question tool T3 does not mark as waiting (the Antigravity adapter imports
// this). Claude asks through AskUserQuestion, which T3 marks itself, so the plugin's own hooks never use it.
import { HEADLINE } from './prompt.ts'
import { isMarked, isPlaceholder, MARK, RENAME_TOOL, unmarked } from './t3.ts'

export type Decision = { decision: 'block'; reason: string } | undefined

/** The context to add for a thread titled `title`; `notifies` is false for a worker, whose parent reports for it. */
export function contextFor(title: string, notifies = true): string {
  const lines = [`t3-question-marker: this T3 thread is titled "${title}".`]
  if (notifies) lines.push(HEADLINE)
  if (isMarked(title)) {
    lines.push(
      `Its ${MARK.trim()} mark is from questions the user has now answered: before anything else, rename it to "${unmarked(title)}" with ${RENAME_TOOL}.`,
    )
  }
  const target = isPlaceholder(title)
    ? `"${MARK}<a 3–6 word title for this thread>" (the current title is just the truncated first message)`
    : `"${MARK}${unmarked(title)}"`
  lines.push(
    `If this turn's reply will end with a ❓ section, rename the thread to ${target} with ${RENAME_TOOL} before you write that reply, so the reply stays the turn's last message.`,
  )
  return lines.join(' ')
}

/** Whether to block the stop, given what the reply asks and how the thread is titled. */
export function decide(questions: boolean, title: string): Decision {
  const marked = isMarked(title)
  if (questions && !marked) {
    const target = isPlaceholder(title)
      ? `"${MARK}<a 3–6 word title for this thread>" (its title is still the truncated first message)`
      : `"${MARK}${title}"`
    return blockWith(`rename this thread to ${target}`, 'your closing ❓ section, word for word')
  }
  if (!questions && marked) {
    return blockWith(`rename this thread back to "${unmarked(title)}"`, 'your reply in full')
  }
  return undefined
}

function blockWith(rename: string, repeat: string): Decision {
  return {
    decision: 'block',
    reason:
      `t3-question-marker: ${rename} with ${RENAME_TOOL}. T3 shows only a turn's last message, ` +
      `so then end the turn by repeating ${repeat}. Next time, rename before you write the reply.`,
  }
}
