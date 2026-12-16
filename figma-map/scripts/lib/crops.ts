// Crops on disk: <name>.png, with the id of the node it was cut from beside it in <name>.node.
// shots.ts writes the pair; render.ts reads the node back to link the row that shows the crop.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'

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
