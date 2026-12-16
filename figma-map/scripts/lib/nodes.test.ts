import { expect, test } from 'bun:test'
import { nodeKey, type ScreenWidths, screenKeys } from './nodes.ts'

const inventory = (widths: Record<string, number | undefined>): ScreenWidths => ({
  flows: [{ screens: Object.entries(widths).map(([id, w]) => ({ id, w })) }],
})

test("a node's key is its URL form, whichever form it came in", () => {
  expect([nodeKey('8791:1567021'), nodeKey('8791-1567021'), nodeKey('I1:2;3:4')]).toEqual(['8791-1567021', '8791-1567021', 'I1-2;3-4'])
})

test('a frame much narrower than the usual screen is a component, not a screen', () => {
  expect([...screenKeys(inventory({ '1:1': 1366, '1:2': 1366, '1:3': 600, '1:4': 1280 }))]).toEqual(['1-1', '1-2', '1-4'])
})

test('one oversized frame does not turn the real screens into components', () => {
  expect(screenKeys(inventory({ '1:1': 1366, '1:2': 1366, '1:3': 4000 })).size).toBe(3)
})

test('a frame with no width recorded is a screen', () => {
  expect([...screenKeys(inventory({ '1:1': undefined, '1:2': undefined, '1:3': undefined, '1:4': 1366, '1:5': 600 }))]).toEqual([
    '1-1',
    '1-2',
    '1-3',
    '1-4',
  ])
})

test('a missing inventory has no screens', () => {
  expect(screenKeys(null).size).toBe(0)
})
