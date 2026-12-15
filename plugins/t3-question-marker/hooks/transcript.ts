// Reading a Claude Code transcript (JSONL): its entries, their content blocks, and where the current turn starts.

export type Block = { type?: string; text?: string; name?: string; input?: Record<string, unknown> }
export type Entry = { type?: string; isMeta?: boolean; message?: { id?: string; content?: unknown } }

/** Every entry that parses; a line that is not JSON is skipped. */
export function entries(jsonl: string): Entry[] {
  return jsonl
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map(parse)
    .filter((entry): entry is Entry => entry !== undefined)
}

function parse(line: string): Entry | undefined {
  try {
    return JSON.parse(line) as Entry
  } catch {
    return undefined
  }
}

export function blocksOf(entry: Entry): Block[] {
  const content = entry.message?.content
  if (typeof content === 'string') return [{ type: 'text', text: content }]
  return Array.isArray(content) ? (content as Block[]) : []
}

export function textOf(entry: Entry): string {
  return blocksOf(entry)
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
}

/** The index of the prompt that started the last turn: a user entry with text that is not meta (tool results have none); -1 when none. */
export function turnStart(list: Entry[]): number {
  return list.findLastIndex((entry) => entry.type === 'user' && entry.isMeta !== true && textOf(entry) !== '')
}
