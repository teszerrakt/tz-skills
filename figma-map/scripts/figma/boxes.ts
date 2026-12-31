// Figma side, read-only. Print the paste-ready script with:
//   bun scripts/figma.ts boxes --args '{"crops":[{"node":"<crop's node id>","inside":["<node id>", …]}, …]}'
// Where each node sits inside a crop, as percentages of the crop: what a question's "Mark {<node id>}" is drawn from.
// A node outside the crop, or one that is gone, comes back null.
import { boxInside } from '../lib/boxes.ts'
import type { MarkBoxes } from '../lib/types.ts'

export type BoxesArgs = { crops: { node: string; inside: string[] }[] }

/** A crop is exported at its render bounds, which a shadow makes larger than its layout box. */
async function bounds(id: string, asExported: boolean): Promise<Rect | null> {
  const node = await figma.getNodeByIdAsync(id)
  if (!node || !('absoluteBoundingBox' in node)) return null
  return (asExported && 'absoluteRenderBounds' in node ? node.absoluteRenderBounds : null) ?? node.absoluteBoundingBox
}

export async function main(args: BoxesArgs): Promise<MarkBoxes> {
  const result: MarkBoxes = {}
  for (const crop of args.crops) {
    const outer = await bounds(crop.node, true)
    const boxes = (result[crop.node] ??= {})
    for (const id of crop.inside) {
      const inner = await bounds(id, false)
      boxes[id] = outer && inner ? boxInside(outer, inner) : null
    }
  }
  return result
}
