// Which Figma node each heading and variant row links, and what is wrong with it. Pure functions only.
import type { Doc, Item } from './doc.ts'
import type { FlowInventory } from './types.ts'

/** Figma writes one id two ways: "8791:1567021" in the API, "8791-1567021" in a URL. This is the URL form. */
export const nodeKey = (id: string) => id.replaceAll(':', '-')

/** The file shots.ts writes beside a crop, holding the id of the node it was cut from. */
export const nodeFile = (crop: string) => `${crop.replace(/\.[^./]*$/, '')}.node`

/** A frame narrower than this share of the section's usual screen is a component drawn on its own. */
const SCREEN_SHARE = 2 / 3

/**
 * The inventory's whole screens, as node keys. It lists every frame at least 400px tall, so a 600px-wide modal drawn
 * beside the 1366px screens is in it too; that one is left out. A frame with no width recorded counts as a screen.
 */
export function screenKeys(inventory: FlowInventory | null): Set<string> {
  const frames = inventory?.flows.flatMap((f) => f.screens) ?? []
  const counts = new Map<number, number>()
  for (const { w } of frames) counts.set(w, (counts.get(w) ?? 0) + 1)
  const usual = [...counts].toSorted(([aw, an], [bw, bn]) => bn - an || bw - aw)[0]?.[0] ?? 0
  return new Set(frames.filter((f) => !f.w || f.w >= usual * SCREEN_SHARE).map((f) => nodeKey(f.id)))
}

type Linked = { node?: string; status?: string }

/**
 * Gives every component, part and variant row with no {node} its crop's node, and returns a warning for each one whose
 * link would mislead. A page is a screen, so its own {node} is left alone.
 */
export function resolveNodes(doc: Doc, screens: Set<string>, cropNode: (path: string) => string | undefined): string[] {
  const warnings: string[] = []

  const link = (row: Linked, label: string, images: string[], needsCrop: string) => {
    const drawn = row.status !== 'Not drawn'
    if (row.node && drawn && !images.length) warnings.push(`${label} is drawn at ${row.node} but has no crop${needsCrop}`)
    const cut = images.flatMap((image) => cropNode(image.match(/\(([^)]+)\)$/)?.[1] ?? '') ?? [])
    const { node } = row
    if (node && cut.length && !cut.some((id) => nodeKey(id) === nodeKey(node)))
      warnings.push(`${label}: {node} ${node} is not its crop's node ${cut[0]}`)
    row.node ??= cut[0]
    if (row.node && drawn && screens.has(nodeKey(row.node)))
      warnings.push(`${label} links a whole screen (${row.node}); link the component inside it`)
  }

  const visit = (item: Item) => {
    const images = item.blocks.flatMap((b) => (b.kind === 'img' ? [b.text] : []))
    if (item.kind !== 'page') link(item, `"${item.name}"`, images, ' under its heading')
    for (const v of item.variants) link(v, `variant "${v.name}"`, v.images, '; only a {Not drawn} row goes without one')
    item.children.forEach(visit)
  }
  for (const item of [...doc.pages, ...(doc.shared?.children ?? [])]) visit(item)
  return warnings
}
