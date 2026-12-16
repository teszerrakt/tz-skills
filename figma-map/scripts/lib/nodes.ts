// Node ids as file names, and which frames in the inventory are whole screens. Pure functions only.
import type { FlowInventory } from './types.ts'

/** Figma writes one id two ways: "8791:1567021" in the API, "8791-1567021" in a URL and in our file names. */
export const nodeKey = (id: string) => id.replaceAll(':', '-')

/** A screen's record under `frames/`. */
export const frameFile = (id: string) => `${nodeKey(id)}.json`

/** A frame narrower than this share of the section's usual screen is a component drawn on its own. */
const SCREEN_SHARE = 2 / 3

/**
 * The inventory lists every frame at least 400px tall, so a 600px-wide modal drawn beside the 1366px screens is in it
 * too. These are the node keys of such frames: components, not screens.
 */
export function componentFrames(inventory: FlowInventory | null): Set<string> {
  const screens = inventory?.flows.flatMap((f) => f.screens).filter((s) => s.w) ?? []
  const counts = new Map<number, number>()
  for (const { w } of screens) counts.set(w, (counts.get(w) ?? 0) + 1)
  const usual = [...counts].toSorted(([aw, an], [bw, bn]) => bn - an || bw - aw)[0]?.[0] ?? 0
  return new Set(screens.filter((s) => s.w < usual * SCREEN_SHARE).map((s) => nodeKey(s.id)))
}
