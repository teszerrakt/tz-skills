import { afterAll, describe, expect, test } from 'bun:test'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from './prompt.ts'

const dir = mkdtempSync(join(tmpdir(), 't3-question-marker-prompt-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function fakeCli(title: string, parent: string | null = null): string {
  const path = join(dir, `t3-${Math.random()}`)
  const json = JSON.stringify({ thread: { title, parentThreadId: parent } })
  writeFileSync(path, `#!/bin/sh\nprintf '%s' '${json}'\n`)
  chmodSync(path, 0o755)
  return path
}

const contextOf = (cli: string) => JSON.parse(run({ T3CODE_THREAD_ID: 't1', T3CODE_CLI_PATH: cli })).hookSpecificOutput.additionalContext

describe('run', () => {
  test('adds the context as UserPromptSubmit output in a T3 thread', () => {
    const out = JSON.parse(run({ T3CODE_THREAD_ID: 't1', T3CODE_CLI_PATH: fakeCli('❓ Fix login') }))
    expect(out.hookSpecificOutput.hookEventName).toBe('UserPromptSubmit')
    expect(out.hookSpecificOutput.additionalContext).toContain('at most 100 characters')
  })
  test('never asks to rename the title: AskUserQuestion marks the thread itself', () => {
    expect(contextOf(fakeCli('❓ Fix login'))).not.toContain('rename')
  })
  test('adds nothing in a worker thread, whose parent reports for it', () => {
    expect(run({ T3CODE_THREAD_ID: 't1', T3CODE_CLI_PATH: fakeCli('TRA-1 worker', 'epic-1') })).toBe('')
  })
  test('adds nothing outside T3 or when the CLI is missing', () => {
    expect(run({ T3CODE_CLI_PATH: fakeCli('Fix login') })).toBe('')
    expect(run({ T3CODE_THREAD_ID: 't1', T3CODE_CLI_PATH: join(dir, 'missing') })).toBe('')
  })
})
