// Crops on disk: <name>.png, with the id of the node it was cut from beside it in <name>.node.
// shots.ts writes the pair; render.ts reads the node back to link the row that shows the crop.
import { closeSync, existsSync, openSync, readFileSync, readSync, writeFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'

export type CropSize = { width: number; height: number }

const nodeFile = (file: string) => `${file.replace(/\.[^./]*$/, '')}.node`

export function saveCrop(dir: string, name: string, nodeId: string, bytes: Uint8Array) {
  const file = join(dir, `${name}.png`)
  writeFileSync(file, bytes)
  writeFileSync(nodeFile(file), `${nodeId}\n`)
}

/** A crop's file on disk, relative to the fact base unless absolute; undefined for a remote or inline image. */
export function cropFile(factBase: string, path: string): string | undefined {
  if (/^(https?:|data:)/.test(path)) return undefined
  return isAbsolute(path) ? path : join(factBase, path)
}

/** The node a crop was cut from; undefined for a remote image, or a crop saved before shots.ts recorded it. */
export function cropNode(factBase: string, path: string): string | undefined {
  const file = cropFile(factBase, path)
  return file && existsSync(nodeFile(file)) ? readFileSync(nodeFile(file), 'utf8').trim() : undefined
}

/** A PNG crop's size, from its header; undefined for a remote image, a missing file or another format. */
export function cropSize(factBase: string, path: string): CropSize | undefined {
  const file = cropFile(factBase, path)
  if (!file || !existsSync(file)) return undefined
  const header = Buffer.alloc(24)
  const handle = openSync(file, 'r')
  readSync(handle, header, 0, 24, 0)
  closeSync(handle)
  return header.toString('latin1', 1, 4) === 'PNG' ? { width: header.readUInt32BE(16), height: header.readUInt32BE(20) } : undefined
}
