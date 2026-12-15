#!/usr/bin/env bun
// Stop hook: sends the desktop notification when a turn ends (notify.ts). Every failure path allows the stop silently.
import { existsSync, readFileSync } from 'node:fs'
import { firstLine, firstQuestion, noticeFor, notify, type Notice } from './notify.ts'
import { cliPath, environmentId, threadInfo, threadLink, unmarked, type Env } from './t3.ts'
import { entries, textOf, turnStart, type Entry } from './transcript.ts'

export type HookInput = { transcript_path?: string; stop_hook_active?: boolean; last_assistant_message?: string }

// Openings of the prompts T3 Code sends by itself (ProviderContinuationService, Orchestrator, pullRequestWatch).
// The transcript marks them like typed prompts, so the wording is the only tell.
const AUTOMATIC_PROMPT = /^(?:Delegated tasks? |Update on pull request #\d+)/

export type Turn = { prompt: string; earlierReply: string }

/** The prompt that started the transcript's last turn, and the reply before it. */
export function lastTurn(list: Entry[]): Turn {
  const start = turnStart(list)
  if (start < 0) return { prompt: '', earlierReply: '' }
  return { prompt: textOf(list[start]!), earlierReply: lastAssistantText(list.slice(0, start)) }
}

/** A worker report or PR-watch update notifies only for a new question or a PR ready for review. */
export function worthNotifying(turn: Turn, reply: string): boolean {
  if (!AUTOMATIC_PROMPT.test(turn.prompt)) return true
  // A question still waiting on the user is repeated by every progress report; only a new one is news.
  if (hasQuestions(reply) && firstQuestion(reply) !== firstQuestion(turn.earlierReply)) return true
  const lead = firstLine(reply)
  return /ready for review/i.test(lead) && !/\bnot (?:yet )?ready for review/i.test(lead)
}

/** True when some line opens with `❓`, optionally after Markdown heading `#`s or `**`. */
export function hasQuestions(text: string): boolean {
  return /^[ \t]*(?:#+[ \t]*|\*\*[ \t]*)?❓/mu.test(text)
}

/** The text of the transcript's last assistant message, joining the entries that share its message id. */
export function lastAssistantText(list: Entry[]): string {
  const replies = list.filter((entry) => entry.type === 'assistant')
  const last = replies.findLast((entry) => textOf(entry) !== '')
  if (!last) return ''
  const id = last.message?.id
  if (!id) return textOf(last)
  return replies
    .filter((entry) => entry.message?.id === id)
    .map(textOf)
    .filter((text) => text !== '')
    .join('\n')
}

function readTranscript(input: HookInput): string {
  if (!input.transcript_path || !existsSync(input.transcript_path)) return ''
  return readFileSync(input.transcript_path, 'utf8')
}

/** The whole hook: the stdin JSON in, the stdout JSON out (empty to allow the stop). */
export function run(stdin: string, env: Env = process.env, send: (notice: Notice) => void = (n) => notify(n, env)): string {
  const threadId = env.T3CODE_THREAD_ID
  if (!threadId) return ''
  const input = parseInput(stdin)
  if (!input) return ''
  const thread = threadInfo(threadId, cliPath(env))
  const title = thread?.title
  const transcript = entries(readTranscript(input))
  const reply = input.last_assistant_message || lastAssistantText(transcript)
  const questions = hasQuestions(reply)
  if (thread?.parentThreadId || !worthNotifying(lastTurn(transcript), reply)) return ''
  const environment = environmentId(env)
  send(noticeFor(unmarked(title ?? 'T3 Code'), reply, questions, environment && threadLink(environment, threadId)))
  return ''
}

function parseInput(stdin: string): HookInput | undefined {
  try {
    return JSON.parse(stdin) as HookInput
  } catch {
    return undefined
  }
}

if (import.meta.main) {
  try {
    const out = run(await Bun.stdin.text())
    if (out) process.stdout.write(out)
  } catch {
    // Allow the stop whatever went wrong.
  }
  process.exit(0)
}
