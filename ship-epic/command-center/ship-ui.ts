#!/usr/bin/env bun
// Runs the command center's binary, and downloads it the first time a version is needed.
//   ask      --ticket T --card question.json [--run EPIC]   The card: ../references/question-card.md
//            Or, for a question that needs no card: --question Q --option "Label|what I see" ...
//            [--recommended 0] [--because "..."] [--example "..."]
//            Blocks until answered. Prints "choice: <label>" and/or "text: <words>",
//            then "by: orchestrator" and "decision: D<n>" when the orchestrator answered it under --afk.
//   status   --ticket T --step "9/12" --doing "spec review" [--stopped <reason>] [--pr URL]
//            [--model "Opus 5.5"] [--effort high]
//            Prints "ok", then one "revised: ..." line per answer the user changed.
//   run      --file run.json   What the run ships: id, title, summary, tickets.
//   followup --ticket T --sentence "..." [--anchor path:line]
//   watch    [--every 30]  Runs until killed. One line per new thing the orchestrator must act on:
//            a question, a review hand-off the bot and CI have finished,
//            a finished ticket whose PR has threads open, CI failing or a conflict,
//            a held draft whose `after` ticket merged, a stopped worker, a worker with no update for 30 minutes.
//   questions  Prints each open question: id, ticket, options (* marks the recommended one).
//   answer   --id Q --choice LABEL [--note "..."] --as orchestrator
//            The orchestrator's answer under --afk, labelled as its own.
//   revise   --decision D3 --choice LABEL [--note "..."]   The user's change, typed in the orchestrator chat.
//   finding  --ticket T --id F1 --by "adversarial review" --severity blocker|major|minor|note
//            --claim "..." [--anchor path:line] --outcome open|fixed|refused|withdrawn|held
//            A re-send with the same id updates that finding.
//   finding  --ticket T --by "spec review" --verdict PASS_WITH_NOTES   A whole review's result.
//   profiles [--set "~/.claude,~/.claude-work"]   Prints, or sets, the Claude config folders sessions are
//            read from. --set "" goes back to the server's own profile. The page's Profiles button does the same.
//   open     Opens the command center in the browser.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const RELEASES = 'https://github.com/teszerrakt/tz-skills/releases/download'
const BIN_DIR = path.join(os.homedir(), '.claude/orchestrate/ui/bin')

/** The release file for each machine the workflow builds for. */
const ASSETS: Record<string, string> = {
  'linux-x64': 'ship-ui-linux-x64',
  'darwin-arm64': 'ship-ui-darwin-arm64',
  'win32-x64': 'ship-ui-windows-x64.exe',
}

export function assetFor(machine: string): string {
  const asset = ASSETS[machine]
  if (!asset) throw new Error(`no binary is built for ${machine}; build one and name it in SHIP_UI_BIN (see README.md)`)
  return asset
}

/** The version this checkout's server has, which names its release. */
export function versionIn(manifest: string): string {
  const version = /^ {4}version: "(.+)"$/m.exec(manifest)?.[1]
  if (!version) throw new Error('server-blood/package.blood names no version')
  return version
}

async function fetchFile(url: string): Promise<Buffer> {
  const response = await fetch(url)
  if (response.status === 404) throw new Error(`${url} does not exist yet; the release builds for a few minutes after a merge`)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return Buffer.from(await response.arrayBuffer())
}

/** The binary's path, after downloading it when this version is not here yet. */
export async function install(version: string, asset: string, binDir = BIN_DIR, releases = RELEASES): Promise<string> {
  const binary = path.join(binDir, `ship-ui-${version}${path.extname(asset)}`)
  if (fs.existsSync(binary)) return binary

  console.error(`ship-ui: downloading the command center ${version}`)
  const release = `${releases}/command-center-v${version}`
  const [bytes, sums] = await Promise.all([fetchFile(`${release}/${asset}`), fetchFile(`${release}/SHA256SUMS`)])
  const sum = createHash('sha256').update(bytes).digest('hex')
  if (!sums.toString().split('\n').includes(`${sum}  ${asset}`)) throw new Error(`${asset} does not match its checksum; run it again`)

  fs.mkdirSync(binDir, { recursive: true })
  // Renamed into place, so two sessions that start together never run half a file.
  const partial = `${binary}.${process.pid}`
  fs.writeFileSync(partial, bytes, { mode: 0o755 })
  fs.renameSync(partial, binary)
  return binary
}

function run(binary: string, args: string[]): never {
  // The binary takes this process over, so whoever stops `ask` or `watch` stops the binary itself.
  // Only this side can look up a home folder that the environment leaves out.
  const env = { ...process.env, HOME: process.env.HOME || os.homedir() }
  if (process.platform !== 'win32' && process.execve) process.execve(binary, [binary, ...args], env)
  const { status, error } = spawnSync(binary, args, { stdio: 'inherit' })
  if (error) throw error
  process.exit(status ?? 1)
}

if (import.meta.main) {
  try {
    const version = versionIn(fs.readFileSync(path.join(import.meta.dir, 'server-blood/package.blood'), 'utf8'))
    const binary = process.env.SHIP_UI_BIN || (await install(version, assetFor(`${process.platform}-${process.arch}`)))
    run(binary, process.argv.slice(2))
  } catch (error) {
    console.error(`ship-ui: ${error instanceof Error ? error.message : error}`)
    process.exit(1)
  }
}
