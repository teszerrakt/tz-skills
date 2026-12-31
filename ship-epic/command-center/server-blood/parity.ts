#!/usr/bin/env bun
// Sends the same requests and commands to the Rust and the Blood binary and compares every answer.
//   bun parity.ts <rust binary> <blood binary>
// Goes away with the Rust server, once Blood is the release.
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const [rust, blood] = process.argv.slice(2).map((file) => resolve(file))
if (!rust || !blood) throw new Error('usage: parity.ts <rust binary> <blood binary>')

const work = mkdtempSync(join(tmpdir(), 'parity-'))
const tools = join(work, 'bin')
mkdirSync(tools)

// Stand-ins for gh and claude, so both servers read the same PRs and sessions.
const pr = {
  number: 7,
  title: 'T-1: total',
  url: 'https://github.com/o/r/pull/7',
  state: 'OPEN',
  isDraft: false,
  mergedAt: null,
  headRefName: 't-1-total',
}
const sessions = [{ id: 'a1', sessionId: 's-1', name: 'T-1 total', status: 'busy', cwd: '/w', startedAt: 5, kind: 'background' }]
const tool = (name: string, body: string) => {
  writeFileSync(join(tools, name), `#!/bin/sh\n${body}\n`)
  chmodSync(join(tools, name), 0o755)
}
tool('gh', `case "$1" in pr) cat <<'X'\n${JSON.stringify([pr])}\nX\n;; *) exit 1;; esac`)
tool('claude', `cat <<'X'\n${JSON.stringify(sessions)}\nX`)

interface Side {
  name: string
  binary: string
  port: number
  data: string
  env: Record<string, string>
  server?: Bun.Subprocess
}

const side = (name: string, binary: string, port: number): Side => {
  const data = join(work, name)
  mkdirSync(data)
  const env = {
    PATH: `${tools}:${process.env.PATH}`,
    HOME: work,
    SHIP_UI_PORT: String(port),
    SHIP_UI_DATA: data,
    SHIP_UI_NO_PING: '1',
    SHIP_UI_HOST: 'linux-headless',
  }
  return { name, binary, port, data, env }
}
function freePort(): number {
  const probe = Bun.serve({ port: 0, fetch: () => new Response() })
  const { port } = probe
  probe.stop(true)
  return port!
}
const sides = [side('rust', rust, freePort()), side('blood', blood, freePort())] as const
type Pair<T> = [T, T]
const both = async <T>(ask: (side: Side) => Promise<T>): Promise<Pair<T>> => [await ask(sides[0]), await ask(sides[1])]

async function start(one: Side) {
  one.server = Bun.spawn([one.binary, 'serve'], { env: one.env, stdout: 'ignore', stderr: 'inherit' })
  for (let i = 0; i < 100; i++) {
    if (
      await fetch(`http://127.0.0.1:${one.port}/api/state`).then(
        (r) => r.ok,
        () => false,
      )
    )
      return
    await Bun.sleep(50)
  }
  throw new Error(`${one.name} did not start`)
}

async function stop(one: Side) {
  one.server?.kill()
  await one.server?.exited
}

/** Ids, times and addresses differ between two runs; everything else must not. */
function settled(text: string, one: Side): string {
  return text
    .replaceAll(one.data, '<data>')
    .replaceAll(`127.0.0.1:${one.port}`, '<origin>')
    .replaceAll(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, '<time>')
    .replaceAll(/(?<![0-9a-f-])[0-9a-f]{8}(?![0-9a-f-])/g, '<id>')
}

/** Told in other words: Rust's JSON library wrote these. The status still has to match. */
const REWORDED = [/^list body/, /^odd card/, /^odd context/, /^watch: watch --every soon/]
/** Rust answers a POST to no route with an empty 405 and Blood with a 404, and a broken escape with a 404 and Blood with a 400. */
const KNOWN = [/^no such route/, /%zz$/]
const status = (reply: string) => reply.split(/[ \n]/, 2).join(' ')

/** The page and the commands read a reply by its keys, so their order does not count. */
const sorted = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sorted)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value)
      .toSorted(([a], [b]) => a.localeCompare(b))
      .map(([key, inner]) => [key, sorted(inner)]),
  )
}

function inKeyOrder(text: string): string {
  try {
    return JSON.stringify(sorted(JSON.parse(text)))
  } catch {
    return text
  }
}

let failed = 0
let passed = 0
let reworded = 0
function compare(what: string, [first, second]: Pair<string>) {
  const isReworded = REWORDED.some((known) => known.test(what)) && status(first) === status(second)
  if (first !== second && (isReworded || KNOWN.some((known) => known.test(what)))) {
    reworded++
    return
  }
  if (first === second) {
    passed++
    return
  }
  failed++
  console.log(`\nDIFFERENT ${what}\n  rust:  ${first.slice(0, 900)}\n  blood: ${second.slice(0, 900)}`)
}

const ids = new Map<string, Pair<string>>()
const JSON_TYPE = { 'content-type': 'application/json' }

async function request(what: string, method: string, path: string, body?: unknown, headers: Record<string, string> = JSON_TYPE) {
  const raw = body === undefined || typeof body === 'string' ? body : JSON.stringify(body)
  const replies = await both(async (one) => {
    const which = one === sides[0] ? 0 : 1
    const address = path.replaceAll(/<(\w+)>/g, (_, name: string) => ids.get(name)?.[which] ?? name)
    const own = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k, v.replace('<port>', String(one.port))]))
    const reply = await fetch(`http://127.0.0.1:${one.port}${address}`, {
      method,
      body: raw as string,
      headers: method === 'GET' ? {} : own,
    })
    const text = await reply.text()
    return {
      text,
      shown: `${reply.status} ${reply.headers.get('content-type')} ${reply.headers.get('cache-control')} ${inKeyOrder(settled(text, one))}`,
    }
  })
  compare(`${what}: ${method} ${path}`, [replies[0].shown, replies[1].shown])
  return replies.map((reply) => reply.text) as Pair<string>
}

const post = (what: string, path: string, body: unknown) => request(what, 'POST', path, body)
const remember = (name: string, replies: Pair<string>, read = (reply: { id: string }) => reply.id) =>
  ids.set(name, replies.map((reply) => read(JSON.parse(reply))) as Pair<string>)

async function command(what: string, args: string[], cwd = work) {
  compare(
    `${what}: ${args.join(' ')}`,
    await both(async (one) => {
      const which = one === sides[0] ? 0 : 1
      const own = args.map((arg) => arg.replaceAll(/<(\w+)>/g, (_, name: string) => ids.get(name)?.[which] ?? name))
      const ran = Bun.spawn([one.binary, ...own], { env: one.env, cwd, stdout: 'pipe', stderr: 'pipe' })
      const [out, err] = await Promise.all([new Response(ran.stdout).text(), new Response(ran.stderr).text()])
      return settled(`exit ${await ran.exited}\n${out}--\n${err}`, one)
    }),
  )
}

const saved = (what: string) =>
  both(async (one) => settled(readFileSync(join(one.data, 'state.json'), 'utf8'), one)).then((files) =>
    compare(`${what}: state.json`, files),
  )

try {
  await both(start)

  // The page and the reads of an empty state.
  for (const path of [
    '/',
    '/index.html',
    '/nothing',
    '/api/state',
    '/api/attention',
    '/api/runs',
    '/api/runs/none',
    '/api/run',
    '/pictures/x.png',
    '/pictures/x.txt',
    '/api/questions/none/wait',
  ]) {
    await request('empty', 'GET', path)
  }
  for (const file of readdirSync(join(import.meta.dir, '../web-blood/dist'))) await request('page', 'GET', `/${file}`)

  // What a post is refused for.
  const update = { ticket: 'T-1', step: '3/12', doing: 'tests' }
  await request('no type', 'POST', '/api/status', update, { 'content-type': 'text/plain' })
  await request('elsewhere', 'POST', '/api/status', update, { ...JSON_TYPE, origin: 'https://evil.example' })
  await request('own page', 'POST', '/api/status', update, { ...JSON_TYPE, origin: 'http://127.0.0.1:<port>' })
  await request('localhost', 'POST', '/api/status', update, { ...JSON_TYPE, origin: 'http://localhost:<port>' })
  await both(async (one) => writeFileSync(join(one.data, 'origins'), ' https://phone.example \n'))
  await request('listed origin', 'POST', '/api/status', update, { ...JSON_TYPE, origin: 'https://phone.example' })
  await request('empty body', 'POST', '/api/status', '')
  await post('list body', '/api/status', [])
  await request('wrong method', 'DELETE', '/api/state')
  await post('no such route', '/api/nothing', {})

  // One run, from its start to its archive.
  const run = {
    id: 'EPIC-1',
    title: 'One',
    summary: 'Two',
    repo: 'r',
    github: 'o/r',
    target: 'main',
    where: 'here',
    tickets: [
      { ticket: 'T-1', title: 'Total', group: 1 },
      { ticket: 'T-2', title: 'Table', group: 2, after: 'T-1', url: 'https://t/2' },
    ],
  }
  await post('no id', '/api/run', { title: 'x' })
  await post('run', '/api/run', run)
  await Bun.sleep(700)
  await request('run', 'GET', '/api/state')
  for (const bad of [{}, { ticket: 'T-1', stopped: 'tired' }, { ticket: 'T-1', step: 5 }, { ticket: 'é'.repeat(60) }])
    await post('odd status', '/api/status', bad)
  await post('status', '/api/status', { ...update, model: 'Opus 5.5', effort: 'high', pr: pr.url })

  const card = JSON.parse(
    readFileSync(join(import.meta.dir, '../../references/question-card.md'), 'utf8')
      .split('```json')[1]!
      .split('```')[0]!
      .replaceAll(/^> ?/gm, ''),
  )
  remember('card', await post('card', '/api/questions', { ticket: 'T-1', card }))
  remember(
    'flags',
    await post('flags', '/api/questions', {
      ticket: 'T-2',
      question: 'Décimals?',
      options: ['No|a', 'Yes|b|c', '', 5],
      recommended: 1,
      because: 'b',
      example: 'e',
    }),
  )
  remember('run', await post('orchestrator', '/api/questions', { question: 'Go on?', options: ['Yes', 'No'] }))
  for (const part of Object.keys(card))
    await post(`card without ${part}`, '/api/questions', { ticket: 'T-1', card: { ...card, [part]: undefined } })
  for (const odd of [5, 'x', [], {}]) await post('odd card', '/api/questions', { card: odd })
  const quote = { title: 'a', from: 'b', quote: 'q' }
  for (const source of [
    { ...quote, image: '/pictures/a.png' },
    { ...quote, code: 'c', html: '<b>1</b>' },
    { ...quote, quote: 5 },
    { ...quote, table: [[1]] },
    { ...quote, wide: false },
  ]) {
    await post('exhibits', '/api/questions', { ticket: 'T-1', card: { ...card, disagree: false, sources: [source] } })
  }
  for (const why of ['\u00a0\u3000', ' why ']) await post('wide blanks', '/api/questions', { ticket: 'T-1', card: { ...card, why } })
  await post('wide blanks', '/api/questions', { question: 'q', options: ['\u00a0z\u3000|\u2003y\u00a0', '|x', 5, 'b', 'c', 'd', 'e', 'f'] })
  await post('context', '/api/questions', { ticket: 'T-1', card: { ...card, context: [{ quote: 'q' }] } })
  for (const context of [[{}], [{ quote: 'q', code: 'c' }], [{ title: 'x', quote: 'q' }]])
    await post('odd context', '/api/questions', { ticket: 'T-1', card: { ...card, context } })
  await request('questions', 'GET', '/api/state')
  await request('questions', 'GET', '/api/attention')
  await command('questions', ['questions'])

  await post('pass', '/api/questions/<card>/pass', {})
  await post('pass again', '/api/questions/<card>/pass', {})
  await post('pass, no owner', '/api/questions/<flags>/pass', {})
  await request('passed', 'GET', '/api/attention')
  await post('empty answer', '/api/questions/<flags>/answer', {})
  await post('answer', '/api/questions/<flags>/answer', { choice: 'Yes', note: 'ok' })
  await post('answer again', '/api/questions/<flags>/answer', { choice: 'No' })
  await post('odd choice', '/api/questions/<run>/answer', { choice: 'Maybe' })
  await command('answer', ['answer', '--id', '<run>', '--choice', 'Yes'])
  await command('answer', ['answer', '--id', '<run>', '--choice', 'Yes', '--as', 'orchestrator'])
  await request('answered', 'GET', '/api/questions/<flags>/wait')
  const [state] = await request('decisions', 'GET', '/api/state')
  const states = await both(async (one) => (await fetch(`http://127.0.0.1:${one.port}/api/state`)).json())
  ids.set('decision', states.map((s) => s.decisions[0]?.id) as Pair<string>)
  if (!JSON.parse(state).decisions.length) throw new Error('no decision to revise')
  await post('revise', '/api/decisions/<decision>/revise', { choice: 'No', note: 'changed' })
  await post('revise to the same', '/api/decisions/<decision>/revise', { choice: 'No', note: 'changed' })
  await post('revise nothing', '/api/decisions/none/revise', { choice: 'No' })
  await command('revise', ['revise', '--decision', 'D1', '--choice', 'No', '--note', 'n'])
  await command('revise', ['revise', '--decision', 'D9', '--choice', 'No'])
  await command('status hands over the revision', ['status', '--ticket', 'T-2', '--step', '4/12'])

  const finding = { ticket: 'T-1', id: 'F1', by: 'spec review', severity: 'major', claim: 'wrong', anchor: 'a.ts:1', outcome: 'open' }
  await post('finding', '/api/findings', finding)
  await post('finding again', '/api/findings', { ...finding, outcome: 'fixed' })
  await post('finding', '/api/findings', { ...finding, id: 'F2' })
  for (const part of ['severity', 'outcome', 'by', 'id', 'ticket', 'claim'])
    await post(`finding without ${part}`, '/api/findings', { ...finding, id: 'F3', [part]: '' })
  await post('odd severity', '/api/findings', { ...finding, severity: 'huge' })
  await post('verdict', '/api/findings', { ticket: 'T-1', by: 'spec review', verdict: 'PASS' })
  for (const ruling of ['fix', 'accept', 'x', '']) await post('rule', '/api/findings/rule', { ticket: 'T-1', id: 'F2', ruling, note: 'n' })
  await post('follow-up', '/api/followups', { ticket: 'T-1', sentence: 's', anchor: 'a:1' })
  await post('follow-up', '/api/followups', { ticket: 'T-1' })
  await command('followup', ['followup', '--ticket', 'T-1', '--sentence', 'later'])
  for (const stopped of [
    'question',
    'waiting-slot',
    'usage-limit',
    'blocked-by-ticket',
    'gate-failed',
    'review',
    'held-draft',
    'merged',
    'done',
  ]) {
    await post(`stopped ${stopped}`, '/api/status', { ticket: 'T-1', stopped })
    await request(`stopped ${stopped}`, 'GET', '/api/attention')
  }
  await post('settings', '/api/settings', { toasts: false })
  await post('settings', '/api/settings', {})
  for (const theme of ['light', 'dark', 'sepia', 'Dark', '', 5, null]) await post(`theme ${theme}`, '/api/settings', { theme })
  await post('settings', '/api/settings', { theme: 'sepia', toasts: true })
  await post('settings', '/api/settings', { theme: 'light', profiles: ['/no/such'] })
  await post('settings', '/api/settings', { theme: 'dark', toasts: true, profiles: [] })
  await post('settings', '/api/settings', { profiles: ['/no/such'] })
  await command('profiles', ['profiles', '--set', work])
  await command('profiles', ['profiles', '--set', ''])
  await Bun.sleep(700)
  await request('all of it', 'GET', '/api/state')
  await saved('all of it')

  // Commands that fail, and one with no meaning.
  await command('usage', [])
  await command('usage', ['dance'])
  await command('version', ['--version'])
  await command('run', ['run'])
  await command('watch', ['watch', '--every', 'soon'])
  await command('ask', ['ask', '--ticket', 'T-1'])
  writeFileSync(join(work, 'list.json'), '[]')
  await command('ask', ['ask', '--card', 'list.json'])
  await command('finding', ['finding', '--ticket', 'T-1'])

  // `ask` blocks until its question is answered, across a restart.
  writeFileSync(join(work, 'shot.png'), 'not really a picture')
  writeFileSync(
    join(work, 'card.json'),
    JSON.stringify({
      ...card,
      sources: [
        { title: 'A', from: 'b', image: 'shot.png' },
        { title: 'C', from: 'd', quote: 'q' },
      ],
    }),
  )
  compare(
    'ask over a restart',
    await both(async (one) => {
      const asked = Bun.spawn([one.binary, 'ask', '--ticket', 'T-9', '--card', 'card.json'], {
        env: one.env,
        cwd: work,
        stdout: 'pipe',
        stderr: 'pipe',
      })
      await Bun.sleep(800)
      await stop(one)
      await start(one)
      const now = await (await fetch(`http://127.0.0.1:${one.port}/api/state`)).json()
      const open = now.questions.find((q: { ticket: string; answer: unknown }) => q.ticket === 'T-9' && !q.answer)
      const picture = await fetch(`http://127.0.0.1:${one.port}${open.sources[0].image}`)
      await fetch(`http://127.0.0.1:${one.port}/api/questions/${open.id}/answer`, {
        method: 'POST',
        headers: JSON_TYPE,
        body: JSON.stringify({ choice: open.options[0].label, note: 'go' }),
      })
      const text = await new Response(asked.stdout).text()
      return settled(
        `${await asked.exited} ${text} ${await new Response(asked.stderr).text()} ${picture.status} ${picture.headers.get('content-type')} ${await picture.text()}`,
        one,
      )
    }),
  )

  // The page's event stream: the whole state at once, then again after a change.
  compare(
    'events',
    await both(async (one) => {
      const events = await fetch(`http://127.0.0.1:${one.port}/api/events`)
      const reader = events.body!.pipeThrough(new TextDecoderStream()).getReader()
      let seen = ''
      const until = async (count: number) => {
        while (seen.split('\n\n').length <= count) {
          const { value, done } = await reader.read()
          if (done) throw new Error('the stream ended')
          seen += value
        }
      }
      await until(1)
      await fetch(`http://127.0.0.1:${one.port}/api/followups`, {
        method: 'POST',
        headers: JSON_TYPE,
        body: '{"ticket":"T-1","sentence":"seen live"}',
      })
      await until(2)
      await reader.cancel()
      return settled(`${events.status} ${events.headers.get('content-type')?.split(';')[0]} ${seen}`, one)
    }),
  )

  // A new run archives the old one.
  await post('next run', '/api/run', { ...run, id: 'EPIC-2' })
  await request('archive', 'GET', '/api/runs')
  await request('archive', 'GET', '/api/runs/EPIC-1')
  await request('archive', 'GET', '/api/runs/EPIC-2')
  await saved('next run')

  // Ids that a path has to escape.
  for (const id of ['epic 12 é', 'a+b', '..x', 'team/42', 'EPIC-3']) {
    await post('escaped id', '/api/run', { ...run, id })
    await request('escaped id', 'GET', `/api/runs/${encodeURIComponent(id)}`)
  }
  for (const id of ['epic 12 é', 'a+b', '..x', 'team/42']) await request('escaped archive', 'GET', `/api/runs/${encodeURIComponent(id)}`)
  await request('escaped archive', 'GET', '/api/runs/%zz')

  // Each binary goes on from the state the other one wrote.
  await both(stop)
  for (const [from, to] of [
    [0, 1],
    [1, 0],
  ] as const) {
    const text = readFileSync(join(sides[from].data, 'state.json'), 'utf8')
    writeFileSync(join(sides[to].data, 'other.json'), text)
  }
  await both(async (one) => writeFileSync(join(one.data, 'state.json'), readFileSync(join(one.data, 'other.json'))))
  await both(start)
  await request('the other one’s file', 'GET', '/api/state')
  await saved('the other one’s file')

  // A theme this version does not know, or none, reads as system.
  for (const theme of ['"sepia"', 'null', '5']) {
    await both(stop)
    await both(async (one) => {
      const file = join(one.data, 'state.json')
      writeFileSync(file, readFileSync(file, 'utf8').replace(/"theme": [^,]+/, `"theme": ${theme}`))
    })
    await both(start)
    await request(`saved theme ${theme}`, 'GET', '/api/state')
  }
} finally {
  await both(stop)
  rmSync(work, { recursive: true })
}
console.log(`${passed} the same, ${reworded} reworded on purpose, ${failed} different`)
process.exit(failed ? 1 : 0)
