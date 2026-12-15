#!/usr/bin/env bun
// PreToolUse hook on AskUserQuestion: blocks an ask that breaks the question-marker shape, saying what to fix.
// It checks only what a script can see; whether the context shows every option is still the reader's call.
// Every failure path allows the ask.
import { existsSync, readFileSync } from 'node:fs'
import type { Env } from './t3.ts'

type Option = { label?: string }
type Question = { question?: string; options?: Option[] }
export type AskInput = { tool_name?: string; tool_input?: { questions?: Question[] }; transcript_path?: string }

type Block = { type?: string; text?: string; name?: string; input?: { title?: string; html?: string; path?: string } }
type Entry = { type?: string; isMeta?: boolean; message?: { content?: unknown } }

const Q_NUMBER = /^Q(\d+)\b/
const LETTERED = /^[A-Z] — /
const RECOMMENDED = '(Recommended)'
// Two `"key": value` pairs on one line: a JSON object that was not pretty-printed.
const ONE_LINE_JSON = /"[^"\n]+"[ \t]*:[ \t]*[^,\n]+,[ \t]*"[^"\n]+"[ \t]*:/

/** What the turn so far holds: each card's title and text, and the reply's text. */
export type Turn = { cards: { title: string; text: string }[]; texts: string[] }

function parse(line: string): Entry | undefined {
  try {
    return JSON.parse(line) as Entry
  } catch {
    return undefined
  }
}

function blocks(entry: Entry): Block[] {
  const content = entry.message?.content
  if (typeof content === 'string') return [{ type: 'text', text: content }]
  return Array.isArray(content) ? (content as Block[]) : []
}

const typed = (entry: Entry) => entry.type === 'user' && entry.isMeta !== true && blocks(entry).some((b) => b.type === 'text' && b.text)

/** The cards and reply text since the user's last typed prompt. */
export function currentTurn(jsonl: string): Turn {
  const entries = jsonl
    .split('\n')
    .filter((l) => l.trim())
    .map(parse)
    .filter((e): e is Entry => !!e)
  const start = entries.findLastIndex(typed)
  const turn: Turn = { cards: [], texts: [] }
  for (const entry of entries.slice(start + 1)) {
    if (entry.type !== 'assistant') continue
    for (const block of blocks(entry)) {
      if (block.type === 'text' && block.text) turn.texts.push(block.text)
      if (block.type === 'tool_use' && block.name?.endsWith('html_render')) {
        const path = block.input?.path
        const html = block.input?.html ?? (path && existsSync(path) ? readFileSync(path, 'utf8') : '')
        turn.cards.push({ title: block.input?.title ?? '', text: htmlText(html) })
      }
    }
  }
  return turn
}

/** HTML as the reader sees it, line by line: tags dropped, entities decoded. */
export function htmlText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

/** Every rule the ask breaks, one line each; empty when it may go ahead. */
export function problems(questions: Question[], turn: Turn, inT3: boolean): string[] {
  const out: string[] = []
  for (const q of questions) {
    const text = q.question ?? ''
    const n = Q_NUMBER.exec(text)?.[1]
    const name = n ? `Q${n}` : `"${text.slice(0, 40)}"`
    if (!n) out.push(`${name} has no Q-number: start it "Q<n> — ", numbered across the thread.`)
    const labels = (q.options ?? []).map((o) => o.label ?? '')
    if (labels.some((l) => !LETTERED.test(l))) out.push(`${name}: label every option "A — …", "B — …" in card order.`)
    if (labels.filter((l) => l.includes(RECOMMENDED)).length !== 1) out.push(`${name}: mark exactly one option "${RECOMMENDED}".`)
    if (inT3 && n && !turn.cards.some((c) => Q_NUMBER.exec(c.title)?.[1] === n)) {
      out.push(`${name} has no card this turn: render it with html_render, titled "${name} — …", before asking.`)
    }
  }
  for (const card of turn.cards) {
    if (ONE_LINE_JSON.test(card.text)) out.push(`card "${card.title}" has JSON with two or more fields on one line: one field per line.`)
  }
  if (turn.texts.some((t) => ONE_LINE_JSON.test(t))) out.push('the reply has JSON with two or more fields on one line: one field per line.')
  return out
}

/** The whole hook: the stdin JSON in, the stdout JSON out (empty to allow the ask). */
export function run(stdin: string, env: Env = process.env): string {
  let input: AskInput
  try {
    input = JSON.parse(stdin) as AskInput
  } catch {
    return ''
  }
  if (input.tool_name !== 'AskUserQuestion') return ''
  const path = input.transcript_path
  const turn = path && existsSync(path) ? currentTurn(readFileSync(path, 'utf8')) : { cards: [], texts: [] }
  const found = problems(input.tool_input?.questions ?? [], turn, !!env.T3CODE_THREAD_ID)
  if (found.length === 0) return ''
  return JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: `question-marker: fix, then ask again.\n- ${found.join('\n- ')}`,
    },
  })
}

if (import.meta.main) {
  try {
    const out = run(await Bun.stdin.text())
    if (out) process.stdout.write(out)
  } catch {
    // Allow the ask whatever went wrong.
  }
  process.exit(0)
}
