// design-map.md as render.ts parses it: pages, their components and parts, the Shared components and the lists.

export const BLOCK_LABELS = ['Interaction', 'Copy', 'Notes'] as const
export type BlockLabel = (typeof BLOCK_LABELS)[number]

export type Bullet = { text: string; children: Bullet[] }
/** A crop: `path` as the markdown gives it, relative to the fact base. */
export type Image = { alt: string; path: string }
export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'img'; image: Image }
  | { kind: 'list'; items: Bullet[] }
  | { kind: 'rules'; items: Bullet[] }
  | { kind: 'table'; rows: string[][] }
/** `details` holds a question source's bullets; every other variant keeps its own in `blocks`. */
export type Variant = {
  name: string
  node?: string
  status?: string
  images: Image[]
  blocks: Record<BlockLabel, Bullet[]>
  details: Bullet[]
}
export type Kind = 'header' | 'page' | 'component' | 'part' | 'shared-root' | 'shared' | 'decisions' | 'questions' | 'question' | 'changed'
export type Item = {
  kind: Kind
  name: string
  node?: string
  badge?: string
  status?: string
  refs: string[]
  shared?: { anchor: string; variant?: string }
  blocks: Block[]
  variants: Variant[]
  children: Item[]
  id: string
  code: string
}
export type Doc = { header: Item; pages: Item[]; shared?: Item; decisions?: Item; questions?: Item; changed?: Item }
