#!/usr/bin/env bun
// PreToolUse hook on AskUserQuestion and html_render: blocks an ask that breaks the question-marker shape, and a question
// card that card.ts did not build, saying what to fix.
// It checks only what a script can see; whether the context shows every option is still the reader's call.
// Every failure path allows the call.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ONE_LINE_JSON } from '../skills/question-marker/scripts/card.ts'
import { isSealed } from '../skills/question-marker/scripts/card-html.ts'
import type { Env } from './t3.ts'
import { blocksOf, entries, turnStart, type Block, type Entry } from './transcript.ts'

type HookInput = {
  tool_name?: string
  tool_input?: { questions?: { question?: string; options?: { label?: string }[] }[] } & Page
  transcript_path?: string
}

type Page = { title?: unknown; html?: unknown; path?: unknown }

/** One question as the picker would show it. */
export type Asked = { question: string; labels: string[] }
export type Card = { title: string; sealed: boolean }
/** What the user has been shown since their last prompt: each card, and the reply's text. */
export type Shown = { cards: Card[]; texts: string[] }

const Q_NUMBER = /^Q(\d+)\b/
const LETTERED = /^[A-Z] — /
const RECOMMENDED = '(Recommended)'
// "Q7 — …" and "Q7 (revised) — …", but not a chart called "Q3 revenue".
const QUESTION_TITLE = /^Q\d+(?: \([^)]*\))? — /
const CARD_SCRIPT = join(import.meta.dir, '../skills/question-marker/scripts/card.ts')
const BUILD_IT = `write its spec and run \`bun ${CARD_SCRIPT} <spec.json>\` (the script's header gives the fields), then render the file by path`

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
  return pageCard(block.input ?? {})
}

function pageCard({ title, html, path }: Page): Card {
  const source = typeof html === 'string' ? html : typeof path === 'string' && existsSync(path) ? readFileSync(path, 'utf8') : ''
  return { title: typeof title === 'string' ? title : '', sealed: isSealed(source) }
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
    const cards = shown.cards.filter((c) => Q_NUMBER.exec(c.title)?.[1] === n)
    if (inT3 && n && cards.length === 0) out.push(`${name} has no card this turn, titled "${name} — …": ${BUILD_IT}, before asking.`)
    else if (inT3 && n && !cards.some((c) => c.sealed)) out.push(`${name}: its card was written by hand. To show it, ${BUILD_IT}.`)
  }
  if (shown.texts.some((t) => ONE_LINE_JSON.test(t)))
    out.push('the reply has JSON with two or more fields on one line: one field per line.')
  return out
}

/** Why this page may not be shown as a question's card; undefined when it may, or when it is not one. */
export function handWritten(page: Page): string | undefined {
  const { title, sealed } = pageCard(page)
  if (sealed || !QUESTION_TITLE.test(title)) return undefined
  return `question-marker: a question's card is never written by hand. For this one, ${BUILD_IT}. If this page asks nothing, take the Q-number off its title.`
}

function deny(reason: string): string {
  return JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
  })
}

/** The whole hook: the stdin JSON in, the stdout JSON out (empty to allow the call). */
export function run(stdin: string, env: Env = process.env): string {
  let input: HookInput
  try {
    input = JSON.parse(stdin) as HookInput
  } catch {
    return ''
  }
  if (input.tool_name?.endsWith('html_render')) {
    const reason = handWritten(input.tool_input ?? {})
    return reason ? deny(reason) : ''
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
  return deny(`question-marker: fix, then ask again.\n- ${found.join('\n- ')}`)
}

if (import.meta.main) {
  try {
    const out = run(await Bun.stdin.text())
    if (out) process.stdout.write(out)
  } catch {
    // Allow the call whatever went wrong.
  }
  process.exit(0)
}
