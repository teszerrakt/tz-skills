import { afterEach, beforeEach, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sync } from './upstream.ts'

const UPSTREAM = 'ship/references/upstream'
let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'upstream-'))
  mkdirSync(join(root, UPSTREAM), { recursive: true })
  mkdirSync(join(root, '.claude-plugin'))
  for (const file of ['deslop.md', 'thermo-nuclear-code-quality-review.md', 'LICENSE']) writeFileSync(join(root, UPSTREAM, file), 'old\n')
  for (const file of ['package.json', '.claude-plugin/plugin.json']) writeFileSync(join(root, file), '{\n  "version": "0.10.9"\n}\n')
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

const read = (path: string) => readFileSync(join(root, path), 'utf8')

test('a changed source replaces its copy and raises both versions once', async () => {
  const changed = await sync(root, async (path) => (path.includes('deslop') ? 'new\n' : 'old\n'))
  expect(changed).toEqual([`${UPSTREAM}/deslop.md`])
  expect(read(`${UPSTREAM}/deslop.md`)).toBe('new\n')
  expect(read('package.json')).toContain('"version": "0.10.10"')
  expect(read('.claude-plugin/plugin.json')).toContain('"version": "0.10.10"')
})

test('current copies change nothing, whatever the line endings of the source', async () => {
  expect(await sync(root, async () => 'old\r\n')).toEqual([])
  expect(read('package.json')).toContain('0.10.9')
})

test('one failed fetch leaves every copy as it was', async () => {
  const failing = sync(root, async (path) => {
    if (path === 'LICENSE') throw new Error('404')
    return 'new\n'
  })
  expect(failing).rejects.toThrow('404')
  await failing.catch(() => {})
  expect(read(`${UPSTREAM}/deslop.md`)).toBe('old\n')
})
