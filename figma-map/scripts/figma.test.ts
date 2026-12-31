import { expect, test } from 'bun:test'
import { buildScript, checkArgs, planDump, SCRIPTS, wrapForFigma } from './figma.ts'
import type { FlowInventory } from './lib/types.ts'

test('arguments are checked before anything is compiled', () => {
  expect(checkArgs('dump', { flows: [{ slug: 'edit', ids: ['8118:43846'], base: '8118:43846' }] })).toEqual([])
  expect(checkArgs('dump', { flows: [{ slug: 'edit', ids: [], base: '8118:43846' }] })).toEqual([
    'flows: each needs "slug", "base" (the flow\'s first screen) and a non-empty "ids"',
  ])
  expect(checkArgs('inventory', { section: '8118-43676' })).toEqual([])
  expect(checkArgs('locate', { base: '1:1', nodes: ['nope'], targets: ['1:2'] })).toEqual([
    'ids: "nope" is not a Figma node id like "8118:43846"',
  ])
  expect(
    checkArgs('locate', {
      groups: [
        { base: '1:1', nodes: ['1:2'], targets: ['1:3'] },
        { base: '2:1', nodes: ['2:2'], targets: ['2:3'] },
      ],
    }),
  ).toEqual([])
  expect(checkArgs('locate', { groups: [] })).toEqual(['groups: a non-empty list of { "base", "nodes", "targets" } is required'])
  expect(checkArgs('candidates', { screens: [{ id: '1:1' }] })).toEqual(['screens: a non-empty list of { "id", "flow" } is required'])
  expect(checkArgs('dump', [])).toEqual(['--args must be a JSON object'])
  expect(checkArgs('outline', { node: '9089:408514', depth: 3 })).toEqual([])
  expect(checkArgs('boxes', { crops: [{ node: '1:2', inside: ['nope'] }] })).toEqual([
    'ids: "nope" is not a Figma node id like "8118:43846"',
  ])
  expect(checkArgs('boxes', { crops: [{ node: '1:2' }] })).toEqual(['crops: a non-empty list of { "node", "inside" } is required'])
  expect(checkArgs('outline', { node: '9089:408514', depth: 9 })).toEqual(['depth: a whole number from 1 to 6'])
})

test('the export line becomes a call whose result returns as JSON, under the tag line and ARGS', () => {
  const script = wrapForFigma('async function m(a){return a}\nexport{m as main};', { section: '1:2' }, 'inv-1')
  expect(script.split('\n')).toEqual([
    '// figma-map-tag: inv-1',
    'const ARGS = {"section":"1:2"};',
    'async function m(a){return a}',
    'return JSON.stringify(await m(ARGS));',
  ])
})

test('every Figma-side script compiles to plain JS with no import or export left', async () => {
  const args = {
    section: '1:2',
    flows: [{ slug: 'a', ids: ['1:2'], base: '1:2' }],
    base: '1:2',
    nodes: ['1:3'],
    targets: ['1:4'],
    screens: [{ id: '1:2', flow: 'a' }],
    node: '1:2',
    crops: [{ node: '1:2', inside: ['1:3'] }],
  }
  for (const name of SCRIPTS) {
    const script = await buildScript(name, args)
    expect(script).toStartWith('const ARGS = ')
    expect(script).toEndWith('(ARGS));')
    expect(script).not.toMatch(/^\s*(import|export)\b/m)
  }
})

const flow = (slug: string, n: number) => ({ name: slug, slug, screens: Array.from({ length: n }, (_, i) => ({ id: `${slug}:${i}` })) })

test('a dump plan packs whole flows into calls; a flow split across calls returns its base once', () => {
  const inventory = { flows: [flow('a', 2), flow('b', 4), flow('c', 1)] } as unknown as FlowInventory
  expect(planDump(inventory, ['a', 'b', 'c'], 4)).toEqual([
    [
      { slug: 'a', base: 'a:0', ids: ['a:0', 'a:1'] },
      { slug: 'b', base: 'b:0', ids: ['b:0', 'b:1'] },
    ],
    [
      { slug: 'b', base: 'b:0', ids: ['b:2', 'b:3'], withBase: false },
      { slug: 'c', base: 'c:0', ids: ['c:0'] },
    ],
  ])
  expect(() => planDump(inventory, ['nope'])).toThrow('no flow "nope"')
})
