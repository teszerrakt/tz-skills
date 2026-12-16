// Reads a fact-base file that an earlier step may not have written.
import { existsSync, readFileSync } from 'node:fs'

export function readJson<T>(path: string, fallback: T): T {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : fallback
}
