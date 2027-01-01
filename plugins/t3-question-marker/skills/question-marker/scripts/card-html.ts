// Draws a checked card as HTML and seals it, so the hook can tell a card this script built from a hand-written one.
export type Show = {
  image?: string
  quote?: string
  code?: string
  diff?: string
  json?: unknown
  table?: string[][]
  html?: string
}
export type Source = Show & { title: string; from: string; note?: string; wide?: boolean }
export type Option = Show & { title: string; says: string; facts?: Record<string, string> }
export type Card = {
  n: number
  question: string
  why: string
  disagree: boolean
  sources?: Source[]
  context?: Show[]
  options: Option[]
  owner?: string
  recommend: { option: string; because: string }
}
export const letter = (i: number) => String.fromCharCode(65 + i)
export const titleOf = (card: Card) => `Q${card.n} — ${card.question}`

type Resolve = (path: string) => string

// Theme variables come from T3 Code; the fallbacks are for a white page anywhere else.
const CSS = `
html,body{margin:0}
body{font:14px/1.5 var(--font-sans,system-ui,sans-serif);color:var(--foreground,#1c1917)}
h3{font-size:16px;line-height:1.35;margin:0 0 4px}
h4{margin:16px 0 6px;font-size:13px;font-weight:600;color:var(--muted-foreground,#57534e)}
p{margin:0}
a{color:var(--info,#1d4ed8)}
code,pre{font-family:var(--font-mono,ui-monospace,monospace);font-size:12.5px}
pre{margin:0;padding:8px 10px;background:var(--muted,#f5f5f4);border-radius:6px;overflow-x:auto}
pre .add{color:var(--success,#15803d)}pre .del{color:var(--destructive,#b91c1c)}
blockquote{margin:0;padding:2px 0 2px 10px;border-left:3px solid var(--border,#d6d3d1)}
img{display:block;max-width:100%;border-radius:4px;background:#fff}
.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%}
th,td{padding:5px 8px;border-bottom:1px solid var(--border,#d6d3d1);text-align:left;vertical-align:top}
th{font-size:12px;font-weight:600;color:var(--muted-foreground,#57534e)}
.sources,.options{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,var(--min)),1fr))}
.sources{--min:300px}.options{--min:200px}.options.four{--min:300px}
.context{display:grid;gap:10px;margin-top:10px}
figure{margin:0;min-width:0}figure.wide{grid-column:1/-1}
figcaption{font-size:12.5px;margin-bottom:4px}
.note{font-size:12.5px;color:var(--muted-foreground,#57534e);margin-top:6px}
.option{min-width:0;border:1px solid var(--border,#d6d3d1);border-radius:var(--radius,8px);padding:10px}
.option.pick{border-color:var(--foreground,#1c1917)}
.option>*+*{margin-top:8px}
.pass{margin-top:10px;font-size:13px;color:var(--muted-foreground,#57534e)}.pass b{color:var(--foreground,#1c1917)}
.recommend{margin-top:12px;padding:12px 16px;background:var(--card,#f5f5f4);border-radius:var(--radius,8px)}
.mock{background:#fff;color:#1c1917;border:1px solid #d6d3d1;border-radius:6px;padding:8px 10px;font-size:13px;overflow-x:auto}
.mock th,.mock td{padding:4px 6px;border-color:#e7e5e4}.mock th{font-size:11px;font-weight:400;color:#78716c}
.mock hr{border:0;border-top:1px solid #e7e5e4;margin:8px -10px}
.mock .muted{color:#78716c;font-size:12px}.mock .link{color:#1d4ed8}.mock .off{opacity:.4}
.mock .num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.mock .chip{display:inline-block;border:1px solid #d6d3d1;border-radius:99px;padding:2px 9px;margin:2px;font-size:12px;white-space:nowrap}
.mock .chip.on{border-color:#1d4ed8;background:#e8eefc;color:#1d4ed8}
.mock .check,.mock .radio{display:inline-block;box-sizing:border-box;width:14px;height:14px;border:1px solid #a8a29e;border-radius:3px;vertical-align:-2px;margin-right:6px}
.mock .radio{border-radius:50%}.mock .check.on{background:#1d4ed8;border-color:#1d4ed8}.mock .radio.on{border:4px solid #1d4ed8}
.mock .head{background:#44403c;color:#fff;margin:-8px -10px 8px;padding:7px 10px}
.mock .bar{background:#1c1917;color:#fff;margin:8px -10px -8px;padding:7px 10px;font-size:12px}
`

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const inline = (s: string) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\n/g, '<br>')

function from(where: string): string {
  if (!/^https?:/.test(where)) return `<code>${esc(where)}</code>`
  const name = /^https?:\/\/(?:www\.)?figma\.com\//.test(where) ? 'Figma' : 'Open'
  return `<a href="${esc(where)}">${name}</a>`
}

const diffLine = (line: string) => {
  const kind = line.startsWith('+') ? 'add' : line.startsWith('-') ? 'del' : ''
  return kind ? `<span class="${kind}">${esc(line)}</span>` : esc(line)
}

function table([head, ...rows]: string[][]): string {
  const cells = (tag: string, row: string[]) => `<tr>${row.map((c) => `<${tag}>${inline(String(c))}</${tag}>`).join('')}</tr>`
  return `<div class="scroll"><table>${cells('th', head ?? [])}${rows.map((r) => cells('td', r)).join('')}</table></div>`
}

function show(o: Show, alt: string, at: Resolve): string {
  if (o.image) return `<img src="${esc(at(o.image))}" alt="${esc(alt)}">`
  if (o.quote) return `<blockquote>${inline(o.quote)}</blockquote>`
  if (o.code) return `<pre>${esc(o.code)}</pre>`
  if (o.diff) return `<pre>${o.diff.split('\n').map(diffLine).join('\n')}</pre>`
  if (o.json !== undefined) return `<pre>${esc(JSON.stringify(o.json, null, 2))}</pre>`
  if (o.table) return table(o.table)
  return o.html ? `<div class="mock">${o.html}</div>` : ''
}

const source = (s: Source, at: Resolve) =>
  `<figure${s.wide ? ' class="wide"' : ''}><figcaption><b>${inline(s.title)}</b> · ${from(s.from)}</figcaption>${show(s, s.title, at)}${s.note ? `<p class="note">${inline(s.note)}</p>` : ''}</figure>`

const option = (o: Option, i: number, card: Card, at: Resolve) =>
  `<div class="option${card.recommend.option === letter(i) ? ' pick' : ''}"><p><b>${letter(i)} — ${inline(o.title)}</b></p>${show(o, o.title, at)}<p>${inline(o.says)}</p></div>`

/** Options with facts and nothing to draw: one row each in a tradeoff table. */
function tradeoffs(card: Card): string {
  const names = Object.keys(card.options[0]?.facts ?? {})
  const rows = card.options.map((o, i) => [`**${letter(i)} — ${o.title}**`, ...names.map((n) => o.facts?.[n] ?? ''), o.says])
  return table([['Option', ...names, 'What you get'], ...rows])
}

function options(card: Card, at: Resolve): string {
  const [first] = card.options
  if (first?.facts && show(first, '', at) === '') return tradeoffs(card)
  const four = card.options.length > 3 ? ' four' : ''
  return `<div class="options${four}">${card.options.map((o, i) => option(o, i, card, at)).join('')}</div>`
}

function body(card: Card, at: Resolve): string {
  const sources = card.sources ?? []
  const { because } = card.recommend
  const picked = card.options[card.recommend.option.charCodeAt(0) - 65]?.title ?? 'Ask stakeholder'
  return [
    `<h3>${inline(titleOf(card))}</h3><p>${inline(card.why)}</p>`,
    sources.length
      ? `<h4>${card.disagree ? 'What disagrees' : 'What we have'}</h4><div class="sources">${sources.map((s) => source(s, at)).join('')}</div>`
      : '',
    card.context?.length ? `<div class="context">${card.context.map((c) => show(c, card.question, at)).join('')}</div>` : '',
    `<h4>Options</h4>${options(card, at)}`,
    card.owner
      ? `<p class="pass"><b>${letter(card.options.length)} — Ask stakeholder</b> Leaves this question open until the ${esc(card.owner)} answers.</p>`
      : '',
    `<div class="recommend">✨ <b>Recommendation: ${card.recommend.option} — ${inline(picked)}.</b> ${inline(because.charAt(0).toUpperCase() + because.slice(1))}</div>`,
  ].join('\n')
}

const SEAL = /^<!doctype html><!-- question-card ([0-9a-f]{16}) -->\n/
const digest = (page: string) => new Bun.CryptoHasher('sha256').update(page.trim()).digest('hex').slice(0, 16)

export function draw(card: Card, at: Resolve): string {
  const page = `<meta charset="utf-8"><title>${esc(titleOf(card))}</title><style>${CSS}</style>\n${body(card, at)}\n`
  return `<!doctype html><!-- question-card ${digest(page)} -->\n${page}`
}

/** True when the script built this card and nothing changed it since. */
export function isSealed(html: string): boolean {
  const seal = SEAL.exec(html)
  return seal !== null && digest(html.slice(seal[0].length)) === seal[1]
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
