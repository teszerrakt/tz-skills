import { afterAll, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from '../skills/question-marker/scripts/card.ts'
import { handWritten, problems, run, shownThisTurn } from './ask.ts'
import { entries } from './transcript.ts'

const dir = mkdtempSync(join(tmpdir(), 't3-question-marker-ask-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

const prompt = (text: string) => ({ type: 'user', message: { content: text } })
const say = (text: string) => ({ type: 'assistant', message: { content: [{ type: 'text', text }] } })
const card = (title: string, html: string) => ({
  type: 'assistant',
  message: { content: [{ type: 'tool_use', name: 'mcp__t3-code__html_render', input: { title, html, height: 400 } }] },
})
const jsonl = (...rows: object[]) => rows.map((e) => JSON.stringify(e)).join('\n')

const goodInput = {
  question: 'Q7 — Keep the old endpoint?',
  options: [{ label: 'A — Keep it (Recommended)' }, { label: 'B — Drop it' }],
}
const good = { question: goodInput.question, labels: goodInput.options.map((o) => o.label) }
const built = build(
  {
    n: 7,
    question: 'Keep the old endpoint?',
    why: 'Closes TK-1. Nothing says who still calls it.',
    disagree: false,
    options: [
      { title: 'Keep it', says: 'Old apps go on working.' },
      { title: 'Drop it', says: 'Less code.' },
    ],
    recommend: { option: 'A', because: 'old apps still call it.' },
  },
  dir,
).html

describe('shownThisTurn', () => {
  test('takes cards and text after the last typed prompt only', () => {
    const turn = shownThisTurn(
      entries(jsonl(prompt('old'), card('Q1 — old', 'x'), prompt('now'), card('Q7 — new', '<b>hi</b>'), say('Recorded.'))),
    )
    expect(turn.cards).toEqual([{ title: 'Q7 — new', sealed: false }])
    expect(turn.texts).toEqual(['Recorded.'])
  })
  test('reads a card given by path', () => {
    const path = join(dir, 'q7.html')
    writeFileSync(path, built)
    const entry = {
      type: 'assistant',
      message: { content: [{ type: 'tool_use', name: 'mcp__t3-code__html_render', input: { title: 'Q7', path } }] },
    }
    expect(shownThisTurn(entries(jsonl(prompt('go'), entry))).cards[0]?.sealed).toBe(true)
  })
})

describe('handWritten', () => {
  test('a question card written by hand is stopped, with the script to run', () => {
    expect(handWritten({ title: 'Q7 — Keep?', html: '<p>Keep?</p>' })).toContain('scripts/card.ts')
    expect(handWritten({ title: 'Q7 (revised) — Keep?', html: '<p>Keep?</p>' })).toBeDefined()
  })
  test('a card from the script passes, and a changed one does not', () => {
    expect(handWritten({ title: 'Q7 — Keep?', html: built })).toBeUndefined()
    expect(handWritten({ title: 'Q7 — Keep?', html: built.replace('Less code', 'Much less code') })).toBeDefined()
  })
  test('a page that is not a question passes', () => {
    expect(handWritten({ title: 'Q3 revenue', html: '<p>chart</p>' })).toBeUndefined()
    expect(handWritten({ title: 'Before and after', html: '<p>x</p>' })).toBeUndefined()
  })
})

describe('problems', () => {
  const withCard = { cards: [{ title: 'Q7 — Keep the old endpoint?', sealed: true }], texts: [] }

  test('a well-formed ask with its card passes', () => {
    expect(problems([good], withCard, true)).toEqual([])
  })
  test('in T3, a question without a card this turn is blocked', () => {
    expect(problems([good], { cards: [], texts: [] }, true)[0]).toContain('Q7 has no card this turn')
  })
  test('in T3, a card written by hand is blocked until the script builds it', () => {
    const byHand = { title: 'Q7 — Keep?', sealed: false }
    expect(problems([good], { cards: [byHand], texts: [] }, true)[0]).toContain('written by hand')
    expect(problems([good], { cards: [byHand, ...withCard.cards], texts: [] }, true)).toEqual([])
  })
  test('outside T3, no card is needed', () => {
    expect(problems([good], { cards: [], texts: [] }, false)).toEqual([])
  })
  test('a card title with a suffix still matches its number', () => {
    expect(problems([good], { cards: [{ title: 'Q7 (revised) — Keep?', sealed: true }], texts: [] }, true)).toEqual([])
  })
  test('no Q-number, unlettered options, no recommendation', () => {
    const found = problems([{ question: 'Keep it?', labels: ['Yes', 'No'] }], withCard, false)
    expect(found).toHaveLength(3)
  })
  test('two recommended options are one too many', () => {
    const q = { question: 'Q7 — Keep?', labels: ['A — Keep (Recommended)', 'B — Drop (Recommended)'] }
    expect(problems([q], withCard, false)[0]).toContain('exactly one')
  })
  test('one-line JSON in the reply is blocked', () => {
    expect(problems([good], { ...withCard, texts: ['see {"a": 1, "b": 2}'] }, true)[0]).toContain('the reply has JSON')
  })
})

const transcript = (...rows: object[]) => {
  const path = join(dir, `t-${Math.random()}.jsonl`)
  writeFileSync(path, jsonl(...rows))
  return path
}
const ask = (questions: object[], path: string) =>
  JSON.stringify({ tool_name: 'AskUserQuestion', tool_input: { questions }, transcript_path: path })

describe('run', () => {
  test('denies with every problem listed', () => {
    const out = JSON.parse(run(ask([goodInput], transcript(prompt('go'))), { T3CODE_THREAD_ID: 't1' }))
    expect(out.hookSpecificOutput.permissionDecision).toBe('deny')
    expect(out.hookSpecificOutput.permissionDecisionReason).toContain('Q7 has no card')
  })
  test('allows a good ask', () => {
    expect(run(ask([goodInput], transcript(prompt('go'), card('Q7 — Keep?', built))), { T3CODE_THREAD_ID: 't1' })).toBe('')
  })
  test('stops a hand-written card before it is shown', () => {
    const render = (html: string) => JSON.stringify({ tool_name: 'mcp__t3-code__html_render', tool_input: { title: 'Q7 — Keep?', html } })
    expect(JSON.parse(run(render('<p>x</p>'), {})).hookSpecificOutput.permissionDecision).toBe('deny')
    expect(run(render(built), {})).toBe('')
  })
  test('ignores other tools and bad stdin', () => {
    expect(run(JSON.stringify({ tool_name: 'Bash' }), {})).toBe('')
    expect(run('nope', {})).toBe('')
  })
})
