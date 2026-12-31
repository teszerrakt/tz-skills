// Which Figma node each heading and variant row links, and the checks on its crop and link.
// resolveNodes fills in each row's node on the doc it is given; the rest are pure.
import type { Doc, Image, Item } from './doc.ts'

/** Figma writes one id two ways: "8791:1567021" in the API, "8791-1567021" in a URL. This is the URL form. */
export const nodeKey = (id: string) => id.replaceAll(':', '-')

/** A frame narrower than this share of the section's usual screen is a component drawn on its own. */
const SCREEN_SHARE = 2 / 3

/** The part of flows.json the screen check reads. An early inventory recorded no widths. */
export type ScreenWidths = { flows: { screens: { id: string; w?: number }[] }[] }

/**
 * The inventory's whole screens, as node keys. It lists every frame at least 400px tall, so a 600px-wide modal drawn
 * beside the 1366px screens is in it too; that one is left out. A frame with no width counts as a screen.
 */
export function screenKeys(inventory: ScreenWidths | null): Set<string> {
  const frames = inventory?.flows.flatMap((f) => f.screens) ?? []
  const counts = new Map<number, number>()
  for (const { w } of frames) if (w) counts.set(w, (counts.get(w) ?? 0) + 1)
  const usual = [...counts].toSorted(([aw, an], [bw, bn]) => bn - an || bw - aw)[0]?.[0] ?? 0
  return new Set(frames.filter((f) => !f.w || f.w >= usual * SCREEN_SHARE).map((f) => nodeKey(f.id)))
}

/**
 * Gives each component, part and variant row the node its crop was cut from; a typed {node} stays only when no crop
 * records one, as in maps cropped before shots.ts did. Warns on each drawn one with no crop or no link, and
 * each that links a whole screen. A page is a screen, so it is left alone. A question's source may quote words alone, or
 * show a whole screen, so it only takes its link.
 */
export function resolveNodes(doc: Doc, screens: Set<string>, cropNode: (path: string) => string | undefined): string[] {
  const warnings: string[] = []

  const link = (row: { node?: string; status?: string }, label: string, images: Image[]) => {
    const drawn = row.status !== 'Not drawn'
    if (drawn && !images.length) warnings.push(`${label} has no crop; only a {Not drawn} one goes without`)
    row.node = images.flatMap((image) => cropNode(image.path) ?? [])[0] ?? row.node
    if (drawn && images.length && !row.node)
      warnings.push(`${label} has no Figma link: its crop records no node; crop it again with shots.ts`)
    if (row.node && drawn && screens.has(nodeKey(row.node)))
      warnings.push(`${label} links a whole screen (${row.node}); link the component inside it`)
  }

  const visit = (item: Item) => {
    const label = `${item.code} "${item.name}"`.trimStart()
    const images = item.blocks.flatMap((b) => (b.kind === 'img' ? [b.image] : []))
    if (item.kind !== 'page') link(item, label, images)
    for (const v of item.variants) link(v, `${label} › "${v.name}"`, v.images)
    item.children.forEach(visit)
  }
  for (const item of [...doc.pages, ...(doc.shared?.children ?? [])]) visit(item)
  for (const source of doc.questions?.children.flatMap((q) => q.variants) ?? [])
    source.node = source.images.flatMap((image) => cropNode(image.path) ?? [])[0] ?? source.node
  return warnings
}
