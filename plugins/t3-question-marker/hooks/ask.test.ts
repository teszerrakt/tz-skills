import { afterAll, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { htmlText, problems, run, shownThisTurn } from './ask.ts'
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
const pretty = '<pre>{\n  "total": "1.00",\n  "currency": "IDR"\n}</pre>'

describe('shownThisTurn', () => {
  test('takes cards and text after the last typed prompt only', () => {
    const turn = shownThisTurn(
      entries(jsonl(prompt('old'), card('Q1 — old', 'x'), prompt('now'), card('Q7 — new', '<b>hi</b>'), say('Recorded.'))),
    )
    expect(turn.cards).toEqual([{ title: 'Q7 — new', text: 'hi' }])
    expect(turn.texts).toEqual(['Recorded.'])
  })
  test('reads a card given by path', () => {
    const path = join(dir, 'q7.html')
    writeFileSync(path, '<p>from file</p>')
    const entry = {
      type: 'assistant',
      message: { content: [{ type: 'tool_use', name: 'mcp__t3-code__html_render', input: { title: 'Q7', path } }] },
    }
    expect(shownThisTurn(entries(jsonl(prompt('go'), entry))).cards[0]?.text).toBe('from file')
  })
})

describe('htmlText', () => {
  test('drops tags, styles and scripts, decodes quotes', () => {
    expect(htmlText('<style>a{b:c}</style><script>x={"a":1,"b":2}</script><td>&quot;a&quot;: 1,</td>')).toBe('"a": 1,')
  })
})

describe('problems', () => {
  const withCard = { cards: [{ title: 'Q7 — Keep the old endpoint?', text: htmlText(pretty) }], texts: [] }

  test('a well-formed ask with its card passes', () => {
    expect(problems([good], withCard, true)).toEqual([])
  })
  test('in T3, a question without a card this turn is blocked', () => {
    expect(problems([good], { cards: [], texts: [] }, true)[0]).toContain('Q7 has no card this turn')
  })
  test('outside T3, no card is needed', () => {
    expect(problems([good], { cards: [], texts: [] }, false)).toEqual([])
  })
  test('a card title with a suffix still matches its number', () => {
    expect(problems([good], { cards: [{ title: 'Q7 (revised) — Keep?', text: '' }], texts: [] }, true)).toEqual([])
  })
  test('no Q-number, unlettered options, no recommendation', () => {
    const found = problems([{ question: 'Keep it?', labels: ['Yes', 'No'] }], withCard, false)
    expect(found).toHaveLength(3)
  })
  test('two recommended options are one too many', () => {
    const q = { question: 'Q7 — Keep?', labels: ['A — Keep (Recommended)', 'B — Drop (Recommended)'] }
    expect(problems([q], withCard, false)[0]).toContain('exactly one')
  })
  test('one-line JSON in a card or the reply is blocked; pretty JSON is not', () => {
    const inline = htmlText('<pre>{ "total": "1.00", "currency": "IDR" }</pre>')
    expect(problems([good], { cards: [{ title: 'Q7 — x', text: inline }], texts: [] }, true)[0]).toContain('one field per line')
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
    expect(run(ask([goodInput], transcript(prompt('go'), card('Q7 — Keep?', pretty))), { T3CODE_THREAD_ID: 't1' })).toBe('')
  })
  test('ignores other tools and bad stdin', () => {
    expect(run(JSON.stringify({ tool_name: 'Bash' }), {})).toBe('')
    expect(run('nope', {})).toBe('')
  })
})
