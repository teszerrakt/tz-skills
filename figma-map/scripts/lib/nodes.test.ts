import { expect, test } from 'bun:test'
import { componentFrames, frameFile } from './nodes.ts'
import type { FlowInventory } from './types.ts'

const inventory = (widths: Record<string, number | null>) =>
  ({ flows: [{ screens: Object.entries(widths).map(([id, w]) => ({ id, w })) }] }) as unknown as FlowInventory

test('a screen record is named by its id with every colon as a dash', () => {
  expect(frameFile('8791:1567021')).toBe('8791-1567021.json')
  expect(frameFile('8791-1567021')).toBe('8791-1567021.json')
})

test('a frame much narrower than the usual screen is a component drawn on its own', () => {
  expect([...componentFrames(inventory({ '1:1': 1366, '1:2': 1366, '1:3': 600, '1:4': 1280 }))]).toEqual(['1-3'])
})

test('one oversized frame does not turn the real screens into components', () => {
  expect([...componentFrames(inventory({ '1:1': 1366, '1:2': 1366, '1:3': 4000 }))]).toEqual([])
})

test('an inventory that is missing or has no widths names none', () => {
  expect(componentFrames(null).size).toBe(0)
  expect(componentFrames(inventory({ '1:1': null })).size).toBe(0)
})
