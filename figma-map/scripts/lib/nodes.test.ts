import { expect, test } from 'bun:test'
import { nodeFile, nodeKey, screenKeys } from './nodes.ts'
import type { FlowInventory } from './types.ts'

const inventory = (widths: Record<string, number | null>) =>
  ({ flows: [{ screens: Object.entries(widths).map(([id, w]) => ({ id, w })) }] }) as unknown as FlowInventory

test("a node's key is its URL form, whichever form it came in", () => {
  expect([nodeKey('8791:1567021'), nodeKey('8791-1567021'), nodeKey('I1:2;3:4')]).toEqual(['8791-1567021', '8791-1567021', 'I1-2;3-4'])
})

test('a crop and its node file never share a path, whatever the image type', () => {
  expect(nodeFile('img/crops/row.png')).toBe('img/crops/row.node')
  expect(nodeFile('img/crops/row.jpg')).toBe('img/crops/row.node')
})

test('a frame much narrower than the usual screen is a component, not a screen', () => {
  expect([...screenKeys(inventory({ '1:1': 1366, '1:2': 1366, '1:3': 600, '1:4': 1280 }))]).toEqual(['1-1', '1-2', '1-4'])
})

test('one oversized frame does not turn the real screens into components', () => {
  expect(screenKeys(inventory({ '1:1': 1366, '1:2': 1366, '1:3': 4000 })).size).toBe(3)
})

test('a frame with no width is a screen; a missing inventory has none', () => {
  expect([...screenKeys(inventory({ '1:1': null, '1:2': null, '1:3': 600 }))]).toEqual(['1-1', '1-2', '1-3'])
  expect(screenKeys(null).size).toBe(0)
})
