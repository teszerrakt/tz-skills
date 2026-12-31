#!/usr/bin/env bun
// Builds a question's card from a small file, and refuses one with a part missing.
//   bun card.ts <spec.json>…    writes Q<n>.html beside each spec; prints the card paths and the picker's questions
// A spec is one card, or a list of them; image paths resolve against the spec's folder.
//   {
//     "n": 7,
//     "question": "What do totals show while a filter is on?",
//     "why": "Closes TK-12. Two frames and a note say three things.",
//     "disagree": true,
//     "sources": [{"title": "Orders, one filter", "from": "<url>, or path:line", "image": "a.png", "note": "…", "wide": true}],
//     "context": [{"table": [["", "Today"], ["Rows", "40"]]}],
//     "options": [{"title": "Count the visible rows", "html": "<table>…</table>", "says": "At most two sentences."}],
//     "owner": "designer",
//     "recommend": {"option": "A", "because": "…"}
//   }
// "disagree" true needs every source that disagrees, two or more. "context", "sources" (when nothing disagrees) and
//   "owner" may be left out; "owner" adds a last option, "Ask stakeholder", which leaves the question open.
// What a source, an option or a context item shows is one of: "image", "quote", "code", "diff", "json" (any value),
//   "table" (rows, the first one the header) or "html" (a small mock, never a source).
// Choices that are prose: give every option the same "facts" ({"Cost": "…", "Risk": "…"}) for a tradeoff table.
// Text takes `code`, **bold** and [a link](url). An "html" mock sits on white paper; its classes are muted, num, link,
//   off, chip, check, radio (with "on"), head, bar.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { draw, htmlText, letter, titleOf, type Card } from './card-html.ts'

type Loose = Record<string, unknown>

export const SHOWS = ['image', 'quote', 'code', 'diff', 'json', 'table', 'html'] as const
const KEYS = {
  card: ['n', 'question', 'why', 'disagree', 'sources', 'context', 'options', 'owner', 'recommend'],
  source: ['title', 'from', 'note', 'wide', ...SHOWS],
  option: ['title', 'says', 'facts', ...SHOWS],
  context: [...SHOWS] as string[],
}
// The picker takes four options at most, and "Ask stakeholder" is one of them.
const MAX_OPTIONS = 4
const MAX_WORDS = 15
// Two `"key": value` pairs on one line: a JSON object that was not pretty-printed.
export const ONE_LINE_JSON = /"[^"\n]+"[ \t]*:[ \t]*[^,\n]+,[ \t]*"[^"\n]+"[ \t]*:/

const has = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const list = (v: unknown): Loose[] => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? (x as Loose) : {})) : [])
const shown = (o: Loose) => SHOWS.filter((k) => o[k] !== undefined)
const unknown = (o: Loose, keys: string[], where: string) =>
  Object.keys(o)
    .filter((k) => !keys.includes(k))
    .map((k) => `${where} has "${k}", which no card draws.`)

export function sentences(text: string): number {
  const plain = text.replace(/\b(?:e\.g|i\.e|etc|vs)\./gi, '')
  return plain.split(/[.!?]+["”’)]*(?:\s+|$)/).filter((s) => s.trim() !== '').length
}

function showProblems(o: Loose, where: string, dir: string): string[] {
  const kinds = shown(o)
  if (kinds.length > 1) return [`${where} shows ${kinds.join(' and ')}: one of them.`]
  if (o.image !== undefined && !(has(o.image) && existsSync(resolve(dir, o.image)))) return [`${where}: no picture at "${o.image}".`]
  const empty = kinds.find((k) => k !== 'json' && k !== 'table' && !has(o[k]))
  if (empty) return [`${where}: "${empty}" is empty.`]
  if (o.table !== undefined && !(Array.isArray(o.table) && o.table.length > 1 && o.table.every(Array.isArray)))
    return [`${where}: "table" is a list of rows, the header first.`]
  return []
}

function sourceProblems(card: Loose, dir: string): string[] {
  const sources = list(card.sources)
  const out: string[] = []
  if (typeof card.disagree !== 'boolean')
    out.push('"disagree" is missing: true when two things say different things, false when nothing does.')
  if (card.disagree === true && sources.length < 2)
    out.push(`"sources" has ${sources.length}: a question that exists because things disagree shows every one of them.`)
  sources.forEach((s, i) => {
    const where = `source ${i + 1}`
    if (!has(s.title)) out.push(`${where} has no "title".`)
    if (!has(s.from)) out.push(`${where} has no "from": its link, or where it is in the code.`)
    if (shown(s).length === 0) out.push(`${where} shows nothing: a picture for a screen, a short quote for text or code.`)
    if (s.html !== undefined) out.push(`${where} is "html": show the thing itself, not a drawing of it.`)
    out.push(...unknown(s, KEYS.source, where), ...showProblems(s, where, dir))
  })
  return out
}

function optionProblems(card: Loose, dir: string): string[] {
  const options = list(card.options)
  const out: string[] = []
  const count = options.length + (has(card.owner) ? 1 : 0)
  if (options.length < 2 || count > MAX_OPTIONS) out.push(`${count} options: two to ${MAX_OPTIONS}, with "Ask stakeholder" counted among them.`)
  options.forEach((o, i) => {
    const where = `option ${letter(i)}`
    if (!has(o.title)) out.push(`${where} has no "title".`)
    if (!has(o.says)) out.push(`${where} has no "says": what the reader gets.`)
    else if (sentences(o.says) > 2) out.push(`${where} says ${sentences(o.says)} sentences: two at most.`)
    out.push(...unknown(o, KEYS.option, where), ...showProblems(o, where, dir))
  })
  const drawn = options.filter((o) => shown(o).length > 0).length
  if (drawn > 0 && drawn < options.length)
    out.push(`${drawn} of ${options.length} options show what they look like: all of them, with the same sample data.`)
  if (drawn > 0 && options.some((o) => o.facts)) out.push('options that show something take no "facts": put the difference in "says".')
  const facts = options.map((o) => Object.keys((o.facts as Loose) ?? {}).join('\n'))
  if (new Set(facts).size > 1) out.push('the options\' "facts" differ: the same names, in the same order, on every option.')
  return out
}

/** Everything that keeps the spec from being a card, one line each; empty when it can be drawn. */
export function problems(card: Loose, dir: string): string[] {
  const out = unknown(card, KEYS.card, 'the card')
  if (!Number.isInteger(card.n) || (card.n as number) < 1) out.push('"n" is missing: the question\'s number, counted across the thread.')
  if (!has(card.question)) out.push('"question" is missing.')
  else if (card.question.trim().split(/\s+/).length >= MAX_WORDS)
    out.push(`"question" is ${MAX_WORDS} words or more: keep it under ${MAX_WORDS}.`)
  if (!has(card.why)) out.push('"why" is missing: what the question closes, and why it is open.')
  out.push(...sourceProblems(card, dir))
  list(card.context).forEach((c, i) => {
    const where = `context ${i + 1}`
    if (shown(c).length === 0) out.push(`${where} shows nothing.`)
    out.push(...unknown(c, KEYS.context, where), ...showProblems(c, where, dir))
  })
  out.push(...optionProblems(card, dir))
  if (card.owner !== undefined && (!has(card.owner) || /\b(?:someone|somebody|anyone|else|other)\b/i.test(card.owner)))
    out.push('"owner" names the role that owns the answer, such as "designer".')
  const letters = [...list(card.options), ...(has(card.owner) ? [{}] : [])].map((_, i) => letter(i))
  const recommend = (card.recommend ?? {}) as Loose
  if (!letters.includes(recommend.option as string))
    out.push(`"recommend.option" is missing: one of ${letters.join(', ') || 'the options'}.`)
  if (!has(recommend.because)) out.push('"recommend.because" is missing.')
  return out
}

/** The card's file: checked, then drawn. Throws with every problem when a part is missing. */
export function build(spec: unknown, dir: string): { card: Card; html: string } {
  const loose = (spec && typeof spec === 'object' ? spec : {}) as Loose
  const found = problems(loose, dir)
  if (found.length > 0) throw new Error(found.join('\n'))
  const card = loose as Card
  const html = draw(card, (path) => resolve(dir, path))
  if (ONE_LINE_JSON.test(htmlText(html)))
    throw new Error('JSON with two or more fields on one line: give it as "json", or one field per line.')
  return { card, html }
}

// The picker shows text as typed.
const plain = (s: string) => s.replace(/`|\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')

/** The card's question as the question picker takes it. */
export function picker(card: Card) {
  const mark = (i: number) => (card.recommend.option === letter(i) ? ' (Recommended)' : '')
  const options = card.options.map((o, i) => ({ label: `${letter(i)} — ${plain(o.title)}${mark(i)}`, description: plain(o.says) }))
  if (card.owner) {
    const i = options.length
    options.push({ label: `${letter(i)} — Ask stakeholder${mark(i)}`, description: `Leaves this question open until the ${card.owner} answers.` })
  }
  return { question: plain(titleOf(card)), header: `Q${card.n}`, multiSelect: false, options }
}

if (import.meta.main) {
  const paths = process.argv.slice(2)
  if (paths.length === 0) {
    console.error('bun card.ts <spec.json>…')
    process.exit(2)
  }
  const cards: string[] = []
  const questions: ReturnType<typeof picker>[] = []
  let failed = false
  for (const path of paths) {
    const dir = dirname(resolve(path))
    for (const spec of [JSON.parse(readFileSync(path, 'utf8'))].flat() as Loose[]) {
      try {
        const { card, html } = build(spec, dir)
        const out = join(dir, `Q${card.n}.html`)
        writeFileSync(out, html)
        cards.push(out)
        questions.push(picker(card))
      } catch (error) {
        failed = true
        console.error(`${path}, Q${spec?.n ?? '?'}: no card.\n- ${(error as Error).message.replaceAll('\n', '\n- ')}`)
      }
    }
  }
  if (cards.length > 0) console.log(JSON.stringify({ cards, questions }, null, 2))
  process.exit(failed ? 1 : 0)
}
