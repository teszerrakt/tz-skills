import { expect, test } from 'bun:test'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cropNode, saveCrop } from './crops.ts'

const factBase = () => mkdtempSync(join(tmpdir(), 'figma-map-crops-'))

test('a saved crop gives back the node it was cut from; a re-crop replaces both', () => {
  const dir = factBase()
  saveCrop(dir, 'edit-gate', '8118:1', new Uint8Array([1]))
  expect(cropNode(dir, 'edit-gate.png')).toBe('8118:1')
  saveCrop(dir, 'edit-gate', 'I1:2;3:4', new Uint8Array([2]))
  expect([...readFileSync(join(dir, 'edit-gate.png'))]).toEqual([2])
  expect(cropNode(dir, 'edit-gate.png')).toBe('I1:2;3:4')
  expect(cropNode('/elsewhere', join(dir, 'edit-gate.png'))).toBe('I1:2;3:4')
})

test('a remote image and a crop saved without its node give none', () => {
  const dir = factBase()
  writeFileSync(join(dir, 'old.jpg'), 'jpg')
  expect(cropNode(dir, 'old.jpg')).toBeUndefined()
  expect(cropNode(dir, 'https://cdn.example/c.png')).toBeUndefined()
})
