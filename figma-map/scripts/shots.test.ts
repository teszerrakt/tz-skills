import { expect, test } from 'bun:test'
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { findShots, indexCrop, parsePairs } from './shots.ts'

const call = (id: string, nodeId: string) =>
  JSON.stringify({
    type: 'assistant',
    message: { content: [{ type: 'tool_use', id, name: 'mcp__claude_ai_Figma__get_screenshot', input: { nodeId } }] },
  })
const result = (id: string, url: string) =>
  JSON.stringify({
    type: 'user',
    timestamp: '2026-11-09T10:00:00Z',
    message: {
      content: [
        {
          type: 'tool_result',
          tool_use_id: id,
          content: [{ type: 'text', text: `{"image_url":"${url}","width":800,"height":450,"format":"png"}` }],
        },
      ],
    },
  })

test('each node id gets its newest screenshot; nodes not asked for are skipped', () => {
  const transcript = [
    call('a', '1:2'),
    result('a', 'u-old'),
    call('b', '1:3'),
    result('b', 'u-other'),
    call('c', '1:2'),
    result('c', 'u-new'),
  ].join('\n')
  const shots = findShots(transcript, new Set(['1:2']))
  expect([...shots]).toEqual([['1:2', { url: 'u-new', width: 800, height: 450, at: '2026-11-09T10:00:00Z' }]])
})

test('pairs are <node id>=<name>, with an optional .png', () => {
  expect([...parsePairs(['8118:1=edit-gate.png', 'I1:2;3:4=side'])]).toEqual([
    ['8118:1', 'edit-gate'],
    ['I1:2;3:4', 'side'],
  ])
  expect(() => parsePairs(['8118:1'])).toThrow('is not <node id>=<name>')
})

test('index.json maps each crop to its node: a later run adds to it, a re-crop replaces its entry', () => {
  const dir = mkdtempSync(join(tmpdir(), 'figma-map-shots-'))
  indexCrop(dir, 'edit-gate', '8118:1')
  indexCrop(dir, 'edit-side', 'I1:2;3:4')
  indexCrop(dir, 'edit-gate', '8118:9')
  expect(JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))).toEqual({ 'edit-gate.png': '8118:9', 'edit-side.png': 'I1:2;3:4' })
  expect(readdirSync(dir)).toEqual(['index.json'])
})

test('harvesters saving crops at the same time lose no entry', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'figma-map-shots-'))
  const script = (n: number) =>
    `import { indexCrop } from ${JSON.stringify(join(import.meta.dir, 'shots.ts'))}; for (let i = 0; i < 25; i++) indexCrop(${JSON.stringify(dir)}, '${n}-' + i, '${n}:' + i)`
  await Promise.all([1, 2, 3, 4].map((n) => Bun.spawn(['bun', '-e', script(n)]).exited))
  expect(Object.keys(JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')))).toHaveLength(100)
})
