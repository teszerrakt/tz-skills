import { describe, expect, test } from 'bun:test'
import { contextFor, decide } from './title-mark.ts'

describe('contextFor', () => {
  test('an unmarked title: says how to mark it before a reply with questions', () => {
    const context = contextFor('Fix login')
    expect(context).toContain('rename the thread to "❓ Fix login"')
    expect(context).not.toContain('before anything else')
  })
  test('a marked title: unmark first, and mark again only from the bare title', () => {
    const context = contextFor('❓ Fix login')
    expect(context).toContain('before anything else, rename it to "Fix login"')
    expect(context).toContain('rename the thread to "❓ Fix login"')
    expect(context).not.toContain('❓ ❓')
  })

  test('asks for a short headline, except in a worker thread', () => {
    expect(contextFor('Fix login')).toContain('at most 100 characters')
    expect(contextFor('TRA-1 worker', false)).not.toContain('at most 100 characters')
  })
})

describe('decide', () => {
  test('asks to mark an unmarked thread when the reply has questions', () => {
    const reason = decide(true, 'Fix login')?.reason
    expect(reason).toContain('"❓ Fix login"')
    expect(reason).toContain('repeating your closing ❓ section')
  })
  test('asks to unmark a marked thread when the reply has none', () => {
    const reason = decide(false, '❓ Fix login')?.reason
    expect(reason).toContain('back to "Fix login"')
    expect(reason).toContain('repeating your reply in full')
  })
  test('allows when title and reply agree', () => {
    expect(decide(true, '❓ Fix login')).toBeUndefined()
    expect(decide(false, 'Fix login')).toBeUndefined()
  })
})
