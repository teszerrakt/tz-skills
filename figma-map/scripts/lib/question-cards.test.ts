import { expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { render } from '../render.ts'
import { boxInside } from './boxes.ts'

/** A PNG header is all the renderer reads of a crop. */
function png(width: number, height: number): Uint8Array {
  const bytes = Buffer.alloc(24)
  bytes.write('\x89PNG\r\n\x1a\n', 'latin1')
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(height, 20)
  return bytes
}

/** Two crops of a bike rental app: a narrow card cut from 1:2 and a wide row cut from 1:5. */
function factBase(): string {
  const dir = mkdtempSync(join(tmpdir(), 'figma-map-questions-'))
  mkdirSync(join(dir, 'img/crops'), { recursive: true })
  writeFileSync(join(dir, 'img/crops/card.png'), png(320, 200))
  writeFileSync(join(dir, 'img/crops/card.node'), '1:2\n')
  writeFileSync(join(dir, 'img/crops/row.png'), png(1200, 64))
  writeFileSync(join(dir, 'img/crops/row.node'), '1:5\n')
  writeFileSync(join(dir, 'boxes.json'), JSON.stringify({ '1:2': { '1:3': [70, 60, 20, 30], '1:4': null } }))
  return dir
}

const draw = (questions: string) =>
  render(`# Questions\n${questions}`, { factBase: factBase(), fileKey: 'KEY', githubBase: 'https://github.com/o/r/blob/abc' })

const OPEN = `## Q4 What opens the bike's page? {Open}
Two notes disagree.
- For: Designer, Product
- Answer: The whole card.

#### Bike card
![Bike card](img/crops/card.png)
- Mark {1:3}: "Details" link
- The note says "Tap a card to open the bike"

#### Row in the list
![Row](img/crops/row.png)
- Only the arrow is a link
`

test('an open question is a card: who answers, its context, a picture per source and the proposed answer', () => {
  const { html, warnings } = draw(OPEN)
  expect(warnings).toEqual([])
  expect(html).toContain('<article class="qc" id="q4" data-comment-target data-st="open" data-ro="designer product">')
  expect(html).toContain('<span class="tg tg-nd">Open</span><span class="qc-for">For Designer and Product</span>')
  expect(html).toContain('<h3 class="qc-t">What opens the bike\'s page?</h3><div class="qc-c"><p class="p">Two notes disagree.</p></div>')
  expect(html).toContain(
    '<figcaption>Bike card <a class="fig" href="https://www.figma.com/design/KEY/?node-id=1-2">Figma ↗</a></figcaption>',
  )
  expect(html).toContain('<li>The note says &quot;Tap a card to open the bike&quot;</li>')
  expect(html).toContain('<div class="qc-a"><b>Proposed answer</b>The whole card.</div>')
})

test('a mark is boxed where boxes.json puts it, and named in the picture’s alt text', () => {
  const { html } = draw(OPEN)
  expect(html).toContain('style="left:70%;top:60%;width:20%;height:30%"></span>')
  expect(html).toContain('<p class="mk-key"><span><i></i>&quot;Details&quot; link</span></p>')
  expect(html).toContain('alt="Bike card. Marked: &quot;Details&quot; link"')
  expect(html).not.toContain('Mark {')
})

test('several marks are numbered over the crop and under it', () => {
  const { html } = draw(OPEN.replace('- The note says', '- Mark {1:3}: the price\n- The note says'))
  expect(html).toContain('height:30%"><b>2</b></span>')
  expect(html).toContain('<span><i>2</i>the price</span>')
})

test('only a source wider than half a column takes the whole row', () => {
  const { html } = draw(OPEN)
  expect(html).toContain('<figure><figcaption>Bike card')
  expect(html).toContain('<figure class="wide"><figcaption>Row in the list')
})

test('a mark with no box in boxes.json is a warning', () => {
  expect(draw(OPEN.replace('{1:3}', '{1:4}')).warnings).toEqual(['Q4 › "Bike card" marks {1:4}, which boxes.json has no box for in 1:2'])
})

test('an open question needs who answers it and a source; an answered one needs its answer', () => {
  expect(draw('## Q1 Which colour? {Open}\n\n## Q2 Which size? {Settled}\n').warnings).toEqual([
    'Q1 is open but no "- For:" says who answers it',
    'Q1 is open but shows no source; add one "####" per place it comes from',
    'Q2 is {Settled} but has no "- Answer:"',
  ])
})

test('a question heading without its code is a warning', () => {
  expect(draw('## Which colour? {Open}\n').warnings).toEqual([
    '"## Which colour? {Open}" in the Question list does not start with its Q<n> code',
  ])
})

test("an older map's table rows become cards; a row under another letter stays in its table", () => {
  const { html, warnings } = draw(
    '| # | Question | Answer | Status |\n|---|---|---|---|\n| Q1 | Who pays for a late return? The note says nothing. | The rider. | Settled |\n| T2 | Audit log | Later | Settled |\n',
  )
  expect(warnings).toEqual([])
  expect(html).toContain('id="q1" data-comment-target data-st="answered"')
  expect(html).toContain('<h3 class="qc-t">Who pays for a late return?</h3><div class="qc-c"><p class="p">The note says nothing.</p></div>')
  expect(html).toContain('<div class="qc-a"><b>Answer</b>The rider.</div>')
  expect(html).toContain('<div class="row" id="t2">')
})

test('people are a filter only when more than one kind answers', () => {
  expect(draw(OPEN).html).toContain('data-qro="product"')
  expect(draw(OPEN.replace(', Product', '')).html).not.toContain('data-qro="designer"')
})

test('a box is a percentage of the crop, cut to what the crop shows', () => {
  const crop = { x: 100, y: 100, width: 200, height: 100 }
  expect(boxInside(crop, { x: 150, y: 125, width: 50, height: 25 })).toEqual([25, 25, 25, 25])
  expect(boxInside(crop, { x: 250, y: 90, width: 100, height: 20 })).toEqual([75, 0, 25, 10])
  expect(boxInside(crop, { x: 400, y: 100, width: 10, height: 10 })).toBeNull()
})
