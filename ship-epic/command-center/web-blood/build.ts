#!/usr/bin/env bun
// Builds dist/: Blood's part as page.wasm, and the browser's files beside it. Either server carries the folder.
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { $ } from 'bun'

const here = import.meta.dir
const dist = join(here, 'dist')

rmSync(dist, { recursive: true, force: true })
mkdirSync(dist)
cpSync(join(here, 'page'), dist, { recursive: true })
await $`blood build page --cdylib --target wasm32-unknown-unknown --release --opt z --lto full -o ${join(dist, 'page.wasm')}`.cwd(here)
