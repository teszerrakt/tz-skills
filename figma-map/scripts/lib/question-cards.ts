// The Question list as cards: each question with a picture of every place it comes from, Open / Answered / All tabs and
// a filter by who answers. render.ts lends its own markdown and crop drawing through `Tools`.
import type { Bullet, Item, Variant } from './doc.ts'
import type { CropSize } from './crops.ts'
import type { MarkBox, MarkBoxes } from './types.ts'

export type Tools = {
  inline: (text: string) => string
  list: (items: Bullet[]) => string
  /** A question's own blocks, or a table of the grooming notes' other codes. */
  blocks: (item: Item) => string
  image: (image: Variant['images'][number]) => string
  size: (path: string) => CropSize | undefined
  figmaUrl: (node: string) => string
  warn: (warning: string) => void
  /** Registers the card's anchor, so two questions with one code are caught. */
  anchor: (id: string) => void
}

type Question = {
  code: string
  title: string
  refs: string[]
  /** What the reader must know first, under the title. */
  context: Item
  roles: string[]
  answer: Bullet[]
  answered: boolean
  sources: Variant[]
}

/** A crop wider than this is unreadable in half a column, so its source takes the whole row. */
const WIDE_CROP = 700
const FIELD = /^(For|Answer)\s*:?\s*(.*)$/i
const MARK = /^Mark\s+\{([^}]+)\}\s*:?\s*(.*)$/i
export const QUESTION_CODE = /^Q\d+$/

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const roleKey = (role: string) => role.toLowerCase().replace(/\s+/g, '-')

function fromHeading(item: Item): Question {
  const context: Item = { ...item, blocks: [] }
  const roles: string[] = []
  const answer: Bullet[] = []
  for (const block of item.blocks) {
    if (block.kind !== 'list') {
      context.blocks.push(block)
      continue
    }
    const rest: Bullet[] = []
    for (const bullet of block.items) {
      const [, field, text] = bullet.text.match(FIELD) ?? []
      if (!field) rest.push(bullet)
      else if (field.toLowerCase() === 'for') roles.push(...text.split(/\s*,\s*|\s+and\s+/).filter(Boolean))
      else answer.push({ text, children: bullet.children })
    }
    if (rest.length) context.blocks.push({ kind: 'list', items: rest })
  }
  return {
    code: item.code,
    title: item.name,
    refs: item.refs,
    context,
    roles,
    answer,
    answered: item.status === 'Settled',
    sources: item.variants,
  }
}

/** The table older maps write: its first sentence ending in "?" is the title, and the rest is the context. */
function fromRow(list: Item, head: string[], row: string[]): Question {
  const cell = (name: string) => row[head.findIndex((h) => h.toLowerCase() === name)] ?? ''
  const [, title, rest] = cell('question').match(/^(.*?\?)\s+(\S.*)$/) ?? [undefined, cell('question'), '']
  const answer = cell('answer').replace(/^Proposed:\s*/i, '')
  return {
    code: row[0],
    title,
    refs: [],
    context: { ...list, blocks: rest ? [{ kind: 'p', text: rest }] : [] },
    roles: [],
    answer: answer ? [{ text: answer, children: [] }] : [],
    answered: /^Settled$/i.test(cell('status')),
    sources: [],
  }
}

/** The list's questions in reading order; a table row under another letter (T2) stays in its table, in `rest`. */
function read(list: Item, warn: Tools['warn']): { questions: Question[]; rest: Item; intro: Item } {
  const questions: Question[] = []
  const rest: Item = { ...list, blocks: [] }
  const intro: Item = { ...list, blocks: [] }
  for (const block of list.blocks) {
    if (block.kind !== 'table') {
      intro.blocks.push(block)
      continue
    }
    const [head, ...rows] = block.rows
    const others = rows.filter((row) => !QUESTION_CODE.test(row[0] ?? ''))
    if (others.length) rest.blocks.push({ kind: 'table', rows: [head, ...others] })
    questions.push(...rows.filter((row) => QUESTION_CODE.test(row[0] ?? '')).map((row) => fromRow(list, head, row)))
  }
  questions.push(...list.children.map(fromHeading))
  for (const q of questions) {
    if (q.answered && !q.answer.length) warn(`${q.code} is {Settled} but has no "- Answer:"`)
    if (q.answered) continue
    if (!q.roles.length) warn(`${q.code} is open but no "- For:" says who answers it`)
    if (!q.sources.length) warn(`${q.code} is open but shows no source; add one "####" per place it comes from`)
  }
  return { questions, rest, intro }
}

/** Several marks are numbered, so their labels go under the crop instead of over what it shows. */
function markHtml([x, y, w, h]: MarkBox, number: string): string {
  return `<span class="mk" aria-hidden="true" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">${number && `<b>${number}</b>`}</span>`
}

/** `boxes` is keyed by the crop's node, which resolveNodes put on the source. */
function picture(source: Variant, marks: RegExpMatchArray[], where: string, boxes: MarkBoxes, tools: Tools): string {
  const [first, ...others] = source.images
  if (!first) {
    if (marks.length) tools.warn(`${where} marks a crop it does not have`)
    return ''
  }
  const inside = source.node ? boxes[source.node.replaceAll('-', ':')] : undefined
  const number = (i: number) => (marks.length > 1 ? String(i + 1) : '')
  const drawn = marks.map(([, node, label], i) => {
    const box = inside?.[node.replaceAll('-', ':')]
    if (!label) tools.warn(`${where} marks {${node}} without saying what it is`)
    if (box) return markHtml(box, number(i))
    tools.warn(`${where} marks {${node}}, which boxes.json has no box for in ${source.node ?? 'a crop with no node'}`)
    return ''
  })
  const labels = marks.map(([, , label], i) => `${number(i)} ${label}`.trim())
  const alt = marks.length ? `${first.alt}. Marked: ${labels.join('; ')}` : first.alt
  const key = marks.map(([, , label], i) => `<span><i>${number(i)}</i>${tools.inline(label)}</span>`).join('')
  const crops = [`${tools.image({ ...first, alt })}${drawn.join('')}`, ...others.map((image) => tools.image(image))]
  return `${crops.map((crop) => `<div class="qm">${crop}</div>`).join('')}${key ? `<p class="mk-key">${key}</p>` : ''}`
}

function sourceHtml(source: Variant, code: string, boxes: MarkBoxes, tools: Tools): string {
  const where = `${code} › "${source.name}"`
  const marks: RegExpMatchArray[] = []
  const details: Bullet[] = []
  for (const bullet of source.details) {
    const mark = bullet.text.match(MARK)
    if (mark) marks.push(mark)
    else details.push(bullet)
  }
  if (!source.images.length && !details.length) tools.warn(`${where} shows nothing: give it a crop or the words it quotes`)
  const wide = source.images.some((image) => (tools.size(image.path)?.width ?? 0) > WIDE_CROP)
  const link = source.node ? ` <a class="fig" href="${tools.figmaUrl(source.node)}">Figma ↗</a>` : ''
  const crops = picture(source, marks, where, boxes, tools)
  return `<figure${wide ? ' class="wide"' : ''}><figcaption>${tools.inline(source.name)}${link}</figcaption>${crops}${details.length ? tools.list(details) : ''}</figure>`
}

function cardHtml(q: Question, boxes: MarkBoxes, tools: Tools): string {
  const id = q.code.toLowerCase()
  tools.anchor(id)
  const state = q.answered ? 'answered' : 'open'
  const tag = `<span class="tg ${q.answered ? 'tg-rev' : 'tg-nd'}">${q.answered ? 'Answered' : 'Open'}</span>`
  const who = q.roles.length ? `<span class="qc-for">For ${q.roles.map(escapeHtml).join(' and ')}</span>` : ''
  const comment = `<button type="button" class="cm-btn" data-cm="${id}" hidden>Comment</button>`
  const refs = q.refs.map((n) => ` ${tools.inline(`[${n}]`)}`).join('')
  const answer = q.answer.map((a) => `${tools.inline(a.text)}${a.children.length ? tools.list(a.children) : ''}`).join('<br>')
  return [
    `<article class="qc" id="${id}" data-comment-target data-st="${state}" data-ro="${q.roles.map(roleKey).join(' ')}">`,
    `<div class="qc-top"><span class="qc-n">${q.code}</span>${tag}${who}${comment}</div>`,
    `<h3 class="qc-t">${tools.inline(q.title)}${refs}</h3>`,
    q.context.blocks.length ? `<div class="qc-c">${tools.blocks(q.context)}</div>` : '',
    q.sources.length ? `<div class="qc-src">${q.sources.map((s) => sourceHtml(s, q.code, boxes, tools)).join('')}</div>` : '',
    answer ? `<div class="qc-a"><b>${q.answered ? 'Answer' : 'Proposed answer'}</b>${answer}</div>` : '',
    '</article>',
  ].join('')
}

const filterButton = (key: string, value: string, text: string) =>
  `<button type="button" data-${key}="${value}" aria-pressed="false">${escapeHtml(text)}<i></i></button>`

/** Hidden until the page's script runs, so a page without it shows every card. */
function filters(questions: Question[]): string {
  const roles = new Map(questions.flatMap((q) => q.roles.map((role) => [roleKey(role), role] as const)))
  const tabs = [filterButton('qst', 'open', 'Open'), filterButton('qst', 'answered', 'Answered'), filterButton('qst', 'all', 'All')]
  const people = [filterButton('qro', 'all', 'Everyone'), ...[...roles].map(([key, role]) => filterButton('qro', key, role))]
  const who = roles.size > 1 ? `<div class="qf-roles" role="group" aria-label="Who answers">${people.join('')}</div>` : ''
  return `<div class="qf" hidden><div class="qf-tabs" role="group" aria-label="Status">${tabs.join('')}</div>${who}</div>`
}

export function questionCards(list: Item, boxes: MarkBoxes, tools: Tools): string {
  const { questions, rest, intro } = read(list, tools.warn)
  const cards = questions.map((q) => cardHtml(q, boxes, tools)).join('')
  const shown = questions.length ? `${filters(questions)}${cards}<p class="q-none" hidden>No questions here.</p>` : ''
  return `${tools.blocks(intro)}${shown}${tools.blocks(rest)}`
}

export const QUESTION_CSS = `
/* Question cards: tabs and people above, then one card per question with its sources side by side. */
.qf { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; justify-content: space-between; margin: 0 0 8px; font-family: var(--sans); }
.qf[hidden], .qc[hidden] { display: none; }
.qf-tabs { display: flex; gap: 20px; flex: 1 1 260px; border-bottom: 1px solid var(--line-strong); }
.qf-tabs button { min-height: 44px; margin-bottom: -1px; padding: 10px 2px; border: 0; border-bottom: 2px solid transparent; background: none; color: var(--muted); font: 600 15px/20px var(--sans); white-space: nowrap; cursor: pointer; }
.qf-tabs button:hover { color: var(--fg); }
.qf-tabs button[aria-pressed="true"] { color: var(--fg); border-color: var(--accent); }
.qf-roles { display: flex; flex-wrap: wrap; gap: 8px; }
.qf-roles button { min-height: 36px; padding: 7px 13px; border: 1px solid var(--line-strong); border-radius: 999px; background: none; color: var(--body); font: 500 14px/18px var(--sans); white-space: nowrap; cursor: pointer; }
.qf-roles button:hover { background: var(--chip); }
.qf-roles button[aria-pressed="true"] { background: var(--fg); border-color: var(--fg); color: var(--bg); }
.qf button i { margin-left: 5px; font-style: normal; font-weight: 500; opacity: .75; font-variant-numeric: tabular-nums; }
.q-none { padding: 32px 0; font-family: var(--sans); color: var(--muted); }
.qc { padding: 36px 0 40px; border-bottom: 1px solid var(--line); font-family: var(--sans); }
.qc-top { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-bottom: 10px; }
.qc-n { margin-left: -6px; padding: 1px 6px; border-radius: 4px; font-weight: 700; font-size: 15px; line-height: 20px; font-variant-numeric: tabular-nums; }
.qc:target .qc-n { background: var(--accent-soft); }
.qc-for { font-size: 13px; line-height: 18px; color: var(--muted); }
.qc-top .cm-btn { margin-left: auto; }
.qc-t { max-width: 720px; margin: 0 0 6px; font: 700 20px/28px var(--sans); text-wrap: pretty; }
.qc-c > * { max-width: 680px; margin: 0 0 12px; font: 16px/25px var(--sans); color: var(--body); }
.qc-c .items li { font-size: 16px; line-height: 25px; }
.qc-src { display: grid; gap: 28px 24px; grid-template-columns: minmax(0, 1fr); margin: 20px 0 24px; }
.qc-src figure { min-width: 0; margin: 0; }
.qc-src figcaption { margin-bottom: 8px; font-size: 14px; line-height: 20px; font-weight: 600; }
.qc-src .fig { margin-left: 6px; font-weight: 400; color: var(--muted); white-space: nowrap; }
.qc-src ul { margin: 10px 0 0; padding: 0; list-style: none; font-size: 14px; line-height: 21px; color: var(--body); }
.qc-src ul ul { margin-top: 4px; padding-left: 18px; list-style: disc; }
.qc-src li + li { margin-top: 4px; }
.qc-src .shot { box-sizing: border-box; width: auto; max-height: 560px; }
.qc-a { box-sizing: border-box; max-width: 720px; padding: 14px 16px; border-radius: 8px; background: var(--chip); font-size: 16px; line-height: 25px; color: var(--body); }
.qc-a > b:first-child { display: block; margin-bottom: 2px; font-size: 13px; line-height: 18px; font-weight: 600; color: var(--muted); }
.qc-a ul { margin: 4px 0 0; padding-left: 20px; }
.qc[data-st="answered"] .qc-a { background: var(--rev-bg); color: var(--fg); }
.qc[data-st="answered"] .qc-a > b:first-child { color: var(--rev-fg); }
@container (min-width: 720px) {
  .qc-src { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .qc-src .wide, .qc-src figure:only-child { grid-column: 1 / -1; }
}
/* A mark is drawn over the crop, in the card and in the crop viewer. */
.qm { position: relative; width: fit-content; max-width: 100%; }
.qm + .qm { margin-top: 8px; }
.mk { position: absolute; border-radius: 3px; outline: 2px solid var(--mark); outline-offset: 2px; pointer-events: none; }
.mk b { position: absolute; top: -12px; left: -12px; min-width: 18px; border-radius: 9px; background: var(--mark); color: #fff; font: 700 11px/18px var(--sans); text-align: center; }
.mk-key { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 8px 0 0; font-size: 14px; line-height: 20px; }
.mk-key span { display: inline-flex; align-items: center; gap: 6px; }
.mk-key i { flex: none; box-sizing: border-box; min-width: 18px; height: 18px; border: 2px solid var(--mark); border-radius: 4px; font: 700 11px/14px var(--sans); text-align: center; }
@media print { .qf { display: none; } }
`

export const QUESTION_SCRIPT = `<script>
(() => {
  const cards = [...document.querySelectorAll(".qc")], bar = document.querySelector(".qf"), none = document.querySelector(".q-none");
  if (!bar) return;
  const tabs = [...bar.querySelectorAll("[data-qst]")], people = [...bar.querySelectorAll("[data-qro]")];
  let state = cards.some((c) => c.dataset.st === "open") ? "open" : "all", role = "all";
  const fits = (c, s, r) => (s === "all" || c.dataset.st === s) && (r === "all" || c.dataset.ro.split(" ").includes(r));
  const count = (s, r) => cards.filter((c) => fits(c, s, r)).length;
  const paint = (b, on, n) => { b.setAttribute("aria-pressed", String(on)); b.querySelector("i").textContent = n; };
  const draw = () => {
    for (const c of cards) c.hidden = !fits(c, state, role);
    none.hidden = count(state, role) > 0;
    for (const b of tabs) paint(b, b.dataset.qst === state, count(b.dataset.qst, role));
    for (const b of people) paint(b, b.dataset.qro === role, count(state, b.dataset.qro));
  };
  for (const b of tabs) b.addEventListener("click", () => { state = b.dataset.qst; draw(); });
  for (const b of people) b.addEventListener("click", () => { role = b.dataset.qro; draw(); });
  // A link to a question lands on its card, whatever tab is open.
  const reveal = (hash) => {
    const card = cards.find((c) => "#" + c.id === hash);
    if (!card || !card.hidden) return card;
    state = card.dataset.st; role = "all"; draw();
    return card;
  };
  draw();
  bar.hidden = false;
  document.addEventListener("click", (e) => { const a = e.target.closest?.('a[href^="#"]'); if (a) reveal(a.getAttribute("href")); }, true);
  addEventListener("hashchange", () => reveal(location.hash)?.scrollIntoView());
  if (location.hash) reveal(location.hash)?.scrollIntoView();
})();
</script>
`
