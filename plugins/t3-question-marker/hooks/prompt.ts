#!/usr/bin/env bun
// UserPromptSubmit hook: asks the agent to open its reply with a sentence the desktop notification can show.
// Every failure path adds nothing.
import { BODY_MAX } from './notify.ts'
import { cliPath, threadInfo, type Env } from './t3.ts'

type Output = { hookSpecificOutput: { hookEventName: 'UserPromptSubmit'; additionalContext: string } }

export const HEADLINE = `Open your reply with one plain sentence of at most ${BODY_MAX} characters that says the outcome, with no links or Markdown: the desktop notification shows that line.`

/** The whole hook: the stdin JSON in, the stdout JSON out (empty to add nothing). A worker's parent reports for it. */
export function run(env: Env = process.env): string {
  const threadId = env.T3CODE_THREAD_ID
  if (!threadId) return ''
  const thread = threadInfo(threadId, cliPath(env))
  if (!thread || thread.parentThreadId) return ''
  const output: Output = { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: `t3-question-marker: ${HEADLINE}` } }
  return JSON.stringify(output)
}

if (import.meta.main) {
  try {
    const out = run()
    if (out) process.stdout.write(out)
  } catch {
    // Add nothing whatever went wrong.
  }
  process.exit(0)
}
