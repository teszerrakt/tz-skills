#!/usr/bin/env bun
// Copies Cursor's skill files into ship/references/upstream/ word for word, and raises the plugin's version when one changed.
//   bun scripts/upstream.ts    prints each file it replaced, or nothing when all are current
// .github/workflows/upstream-skills.yml runs it weekly and opens the pull request.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const SOURCE = 'https://raw.githubusercontent.com/cursor/plugins/main/cursor-team-kit'
const COPIES = [
  { from: 'skills/deslop/SKILL.md', to: 'ship/references/upstream/deslop.md' },
  { from: 'skills/thermo-nuclear-code-quality-review/SKILL.md', to: 'ship/references/upstream/thermo-nuclear-code-quality-review.md' },
  { from: 'LICENSE', to: 'ship/references/upstream/LICENSE' },
]
// check:versions fails when these two differ.
const VERSIONED = ['package.json', '.claude-plugin/plugin.json']

/** Replaces each copy that differs from its source, and returns the paths it replaced. */
export async function sync(root: string, read: (path: string) => Promise<string>): Promise<string[]> {
  // Every fetch finishes before the first write, so a failed one leaves the copies as they were.
  // .gitattributes stores LF, so a CRLF source would otherwise count as changed every week.
  const latest = await Promise.all(COPIES.map(async ({ from, to }) => ({ to, text: (await read(from)).replaceAll('\r\n', '\n') })))
  const changed = latest.filter(({ to, text }) => readFileSync(join(root, to), 'utf8') !== text)
  for (const { to, text } of changed) writeFileSync(join(root, to), text)
  if (changed.length) for (const file of VERSIONED) raisePatch(join(root, file))
  return changed.map(({ to }) => to)
}

function raisePatch(file: string) {
  const text = readFileSync(file, 'utf8')
  const raised = text.replace(/("version": "\d+\.\d+\.)(\d+)"/, (_, head, patch) => `${head}${Number(patch) + 1}"`)
  if (raised === text) throw new Error(`${file} has no x.y.z version to raise`)
  writeFileSync(file, raised)
}

async function fetchSource(path: string): Promise<string> {
  const response = await fetch(`${SOURCE}/${path}`)
  if (!response.ok) throw new Error(`${SOURCE}/${path} answered ${response.status}; if Cursor moved it, update COPIES`)
  return response.text()
}

if (import.meta.main) for (const path of await sync(resolve(import.meta.dir, '..'), fetchSource)) console.log(path)
