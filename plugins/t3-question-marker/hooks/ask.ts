#!/usr/bin/env bun
// PreToolUse hook on AskUserQuestion: blocks an ask that breaks the question-marker shape, saying what to fix.
// It checks only what a script can see; whether the context shows every option is still the reader's call.
// Every failure path allows the ask.
import { existsSync, readFileSync } from 'node:fs'
import type { Env } from './t3.ts'
import { blocksOf, entries, turnStart, type Block, type Entry } from './transcript.ts'

type AskInput = {
  tool_name?: string
  tool_input?: { questions?: { question?: string; options?: { label?: string }[] }[] }
  transcript_path?: string
}

/** One question as the picker would show it. */
export type Asked = { question: string; labels: string[] }
export type Card = { title: string; text: string }
/** What the user has been shown since their last prompt: each card, and the reply's text. */
export type Shown = { cards: Card[]; texts: string[] }

const Q_NUMBER = /^Q(\d+)\b/
const LETTERED = /^[A-Z] — /
const RECOMMENDED = '(Recommended)'
// Two `"key": value` pairs on one line: a JSON object that was not pretty-printed.
const ONE_LINE_JSON = /"[^"\n]+"[ \t]*:[ \t]*[^,\n]+,[ \t]*"[^"\n]+"[ \t]*:/

export function shownThisTurn(list: Entry[]): Shown {
  const shown: Shown = { cards: [], texts: [] }
  for (const entry of list.slice(turnStart(list) + 1)) {
    if (entry.type !== 'assistant') continue
    for (const block of blocksOf(entry)) {
      if (block.type === 'text' && block.text) shown.texts.push(block.text)
      const card = cardOf(block)
      if (card) shown.cards.push(card)
    }
  }
  return shown
}

function cardOf(block: Block): Card | undefined {
  if (block.type !== 'tool_use' || !block.name?.endsWith('html_render')) return undefined
  const { title, html, path } = block.input ?? {}
  const source = typeof html === 'string' ? html : typeof path === 'string' && existsSync(path) ? readFileSync(path, 'utf8') : ''
  return { title: typeof title === 'string' ? title : '', text: htmlText(source) }
}

/** HTML as the reader sees it, line by line: tags dropped, entities decoded. */
export function htmlText(html: string): string {
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

/** Every rule the ask breaks, one line each; empty when it may go ahead. Cards are required only in T3. */
export function problems(asked: Asked[], shown: Shown, inT3: boolean): string[] {
  const out: string[] = []
  for (const { question, labels } of asked) {
    const n = Q_NUMBER.exec(question)?.[1]
    const name = n ? `Q${n}` : `"${question.slice(0, 40)}"`
    if (!n) out.push(`${name} has no Q-number: start it "Q<n> — ", numbered across the thread.`)
    if (labels.some((l) => !LETTERED.test(l))) out.push(`${name}: label every option "A — …", "B — …" in card order.`)
    if (labels.filter((l) => l.includes(RECOMMENDED)).length !== 1) out.push(`${name}: mark exactly one option "${RECOMMENDED}".`)
    if (inT3 && n && !shown.cards.some((c) => Q_NUMBER.exec(c.title)?.[1] === n)) {
      out.push(`${name} has no card this turn: render it with html_render, titled "${name} — …", before asking.`)
    }
  }
  for (const card of shown.cards) {
    if (ONE_LINE_JSON.test(card.text)) out.push(`card "${card.title}" has JSON with two or more fields on one line: one field per line.`)
  }
  if (shown.texts.some((t) => ONE_LINE_JSON.test(t)))
    out.push('the reply has JSON with two or more fields on one line: one field per line.')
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
  const asked = (input.tool_input?.questions ?? []).map((q) => ({
    question: q.question ?? '',
    labels: (q.options ?? []).map((o) => o.label ?? ''),
  }))
  const path = input.transcript_path
  const shown = shownThisTurn(path && existsSync(path) ? entries(readFileSync(path, 'utf8')) : [])
  const found = problems(asked, shown, !!env.T3CODE_THREAD_ID)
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
