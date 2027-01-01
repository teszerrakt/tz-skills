import { afterAll, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build, picker, problems, sentences } from './card.ts'
import { htmlText, isSealed } from './card-html.ts'

const dir = mkdtempSync(join(tmpdir(), 'question-card-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))
writeFileSync(join(dir, 'a.png'), '')

const base = {
  n: 7,
  question: 'What does the total show while a filter is on?',
  why: 'Closes TK-12. A frame and the ticket disagree.',
  disagree: true,
  sources: [
    { title: 'Orders', from: 'https://www.figma.com/design/x', image: 'a.png' },
    { title: 'Ticket', from: 'https://example.com/12', quote: 'The total is hidden.' },
  ],
  options: [
    { title: 'Count the `visible` rows', html: '<b>65</b>', says: 'It matches the rows.' },
    { title: 'Hide it', html: '<i>none</i>', says: 'As the ticket says.' },
  ],
  owner: 'designer',
  recommend: { option: 'A', because: 'people filter to get that sum.' },
}
const found = (change: object) => problems({ ...base, ...change }, dir).join('\n')

describe('problems', () => {
  test('a whole spec has none', () => expect(found({})).toBe(''))
  test('names each part that is missing', () => {
    const none = problems({}, dir).join('\n')
    for (const part of ['"n"', '"question"', '"why"', '"disagree"', 'options', '"recommend.option"', '"recommend.because"'])
      expect(none).toContain(part)
  })
  test('things that disagree are all shown: one source is refused, and none when nothing disagrees is fine', () => {
    expect(found({ sources: base.sources.slice(0, 1) })).toContain('shows every one of them')
    expect(found({ disagree: false, sources: undefined })).toBe('')
  })
  test('a source needs a title, a place and the thing itself', () => {
    expect(found({ sources: [{}, base.sources[1]] }).split('\n')).toHaveLength(3)
    expect(found({ sources: [{ title: 'x', from: 'y', html: '<b>1</b>' }, base.sources[1]] })).toContain('not a drawing')
    expect(found({ sources: [{ title: 'x', from: 'y', image: 'gone.png' }, base.sources[1]] })).toContain('no picture at "gone.png"')
  })
  test('when one option shows what it looks like, every option does', () => {
    expect(found({ options: [base.options[0], { title: 'Hide it', says: 'x' }] })).toContain('1 of 2 options')
  })
  test('facts are the same on every option', () => {
    const say = { says: 'x' }
    expect(
      found({
        options: [
          { title: 'a', ...say, facts: { Cost: '1' } },
          { title: 'b', ...say, facts: { Risk: '1' } },
        ],
      }),
    ).toContain('"facts" differ')
  })
  test('an option takes two sentences, and four options count "Ask stakeholder"', () => {
    expect(found({ options: [base.options[0], { ...base.options[1], says: 'One. Two. Three.' }] })).toContain('says 3 sentences')
    expect(found({ options: [...base.options, ...base.options] })).toContain('5 options')
  })
  test('the owner is a role, never "someone else"', () => expect(found({ owner: 'someone else' })).toContain('names the role'))
  test('a field nothing draws is named', () => expect(found({ qoute: 'x' })).toContain('"qoute"'))
})

test('sentences ignores abbreviations and decimals', () => {
  expect(sentences('Costs 1.5 MB, e.g. a photo. Fine.')).toBe(2)
  expect(sentences('No stop at the end')).toBe(1)
})

describe('build', () => {
  test('draws every part, and seals the page', () => {
    const { html } = build(base, dir)
    const text = htmlText(html)
    for (const part of [
      'Q7 — What does',
      'Closes TK-12',
      'What disagrees',
      'The total is hidden.',
      'A — Count the visible rows',
      '65',
      'C — Ask stakeholder',
    ])
      expect(text).toContain(part)
    expect(text).toContain('Recommendation: A — Count the visible rows. People filter')
    expect(html).toContain(`src="${join(dir, 'a.png')}"`)
    expect(isSealed(html)).toBe(true)
    expect(isSealed(html.replace('65', '66'))).toBe(false)
  })
  test('text is escaped; only a mock is HTML', () => {
    expect(build({ ...base, why: 'Closes <TK-12>.' }, dir).html).toContain('Closes &lt;TK-12&gt;.')
  })
  test('JSON is pretty-printed, and one-line JSON is refused', () => {
    const context = (item: object) => build({ ...base, context: [item] }, dir).html
    expect(htmlText(context({ json: { a: 1, b: 2 } }))).toContain('{\n  "a": 1,\n  "b": 2\n}')
    expect(() => context({ code: '{"a": 1, "b": 2}' })).toThrow('one field per line')
  })
  test('options with facts become a table with a row each', () => {
    const options = ['a', 'b'].map((title) => ({ title, says: 'x', facts: { Cost: `${title}-cost` } }))
    const { html } = build({ ...base, options }, dir)
    expect(html).toContain('<th>Cost</th>')
    expect(html).toContain('<td>b-cost</td>')
  })
})

test('picker carries the card word for word, marks the pick and keeps "Ask stakeholder" last', () => {
  const { options, question } = picker(build(base, dir).card)
  expect(question).toBe('Q7 — What does the total show while a filter is on?')
  expect(options.map((o) => o.label)).toEqual(['A — Count the visible rows (Recommended)', 'B — Hide it', 'C — Ask stakeholder'])
})

test('the command writes the card beside its spec and refuses a broken one', () => {
  const spec = join(dir, 'round.json')
  writeFileSync(spec, JSON.stringify([base, { ...base, n: 8, why: '' }]))
  const run = Bun.spawnSync(['bun', join(import.meta.dir, 'card.ts'), spec])
  expect(run.exitCode).toBe(1)
  expect(JSON.parse(run.stdout.toString()).cards).toEqual([join(dir, 'Q7.html')])
  expect(run.stderr.toString()).toContain('Q8: no card.\n- "why" is missing')
})
