import { afterAll, describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { assetFor, install, versionIn } from './ship-ui.ts'

const ASSET = 'ship-ui-linux-x64'
const BINARY = '#!/bin/sh\necho hello\n'
const sha = createHash('sha256').update(BINARY).digest('hex')

const releases: Record<string, string> = {
  [`/command-center-v1.0.0/${ASSET}`]: BINARY,
  '/command-center-v1.0.0/SHA256SUMS': `${sha}  ${ASSET}\n`,
  [`/command-center-v2.0.0/${ASSET}`]: 'cut off',
  '/command-center-v2.0.0/SHA256SUMS': `${sha}  ${ASSET}\n`,
}
let requests = 0
const host = Bun.serve({
  port: 0,
  fetch(request) {
    requests++
    const body = releases[new URL(request.url).pathname]
    return body === undefined ? new Response('', { status: 404 }) : new Response(body)
  },
})
const binDir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ship-ui-')), 'bin')
const get = (version: string) => install(version, ASSET, binDir, host.url.origin)

afterAll(() => {
  host.stop(true)
  fs.rmSync(path.dirname(binDir), { recursive: true })
})

describe('install', () => {
  test('downloads a version once, and leaves a file that runs', async () => {
    const binary = await get('1.0.0')
    expect(Bun.spawnSync([binary]).stdout.toString()).toBe('hello\n')
    const before = requests
    expect(await get('1.0.0')).toBe(binary)
    expect(requests).toBe(before)
  })

  test('refuses a file that does not match its checksum, and keeps nothing of it', async () => {
    await expect(get('2.0.0')).rejects.toThrow(/does not match its checksum/)
    expect(fs.readdirSync(binDir)).toEqual(['ship-ui-1.0.0'])
  })

  test('says so when the release is still building', async () => {
    await expect(get('3.0.0')).rejects.toThrow(/does not exist yet/)
  })
})

test('the version comes from the package, not from a dependency', () => {
  expect(
    versionIn('Package {\n    name: "ship_ui"\n    version: "1.2.3"\n    deps: [\n        Dep { name: "http", version: "1" }\n    ]\n}\n'),
  ).toBe('1.2.3')
})

test('a machine nothing is built for is named', () => {
  expect(assetFor('win32-x64')).toBe('ship-ui-windows-x64.exe')
  expect(() => assetFor('linux-arm')).toThrow(/no binary is built for linux-arm/)
})
