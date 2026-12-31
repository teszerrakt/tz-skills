// Where one node sits inside another. Pure, so the Figma-side script that uses it is tested here.
import type { MarkBox } from './types.ts'

type Rect = { x: number; y: number; width: number; height: number }

const tenth = (n: number) => Math.round(n * 10) / 10

/** `inner` as percentages of `outer`, cut to what the crop shows; null when none of it is inside. */
export function boxInside(outer: Rect, inner: Rect): MarkBox | null {
  const left = Math.max(inner.x, outer.x)
  const top = Math.max(inner.y, outer.y)
  const right = Math.min(inner.x + inner.width, outer.x + outer.width)
  const bottom = Math.min(inner.y + inner.height, outer.y + outer.height)
  if (right <= left || bottom <= top) return null
  return [
    tenth(((left - outer.x) / outer.width) * 100),
    tenth(((top - outer.y) / outer.height) * 100),
    tenth(((right - left) / outer.width) * 100),
    tenth(((bottom - top) / outer.height) * 100),
  ]
}
