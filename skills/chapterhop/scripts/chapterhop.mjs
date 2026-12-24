#!/usr/bin/env node
// ChapterHop helper. No dependencies, no network.
// size <HANDOFF.md>          prints its token estimate, exits 1 above the 8000-token cap
// next <HANDOFF.md>          prints the next chapter number (1 when the file or its list is missing)
// reminders <session.jsonl>  prints the user's own messages asking to remember something
// exclude <project>          keeps .handoff/ out of git on this computer only
// config [<key> <value>]     prints the settings, or changes one
// backup <local_… id>…       packs each chat's transcript, checks the copy, prints its path
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const LIMIT = 8000

export const tokens = text => Math.ceil(text.length / 4)

// Chapter rows sit under "## Chapters" as "- N · …" or "| N | …"; the section ends at the next "## ".
export function nextChapter(text) {
  const section = text.split(/^## /m).find(s => s.startsWith('Chapters')) ?? ''
  const numbers = [...section.matchAll(/^\s*[-|]\s*(\d+)\s*[·|]/gm)].map(m => Number(m[1]))
  return Math.max(0, ...numbers) + 1
}

const REMIND = /don'?t forget|do not forget|remind me|remember to|keep in mind|make a note|come back to|unutma|hatırlat|aklında tut|aklında bulunsun|not et|not al|sonra bak|ileride/

// Both foldings: "HATIRLAT" needs the Turkish one, "REMIND ME" breaks under it.
const wants = text => [text.toLowerCase(), text.toLocaleLowerCase('tr')].some(t => REMIND.test(t.replaceAll('’', "'")))

// A long message is cut down to the sentences that ask for it, so one at its end is not lost.
const asks = text => text.length <= 500 ? [text] : text.split(/\n|(?<=[.!?])\s+/).filter(wants)

// The user's own typed words only: tool results, skill bodies and other meta lines are skipped.
export function reminders(jsonl) {
  const out = []
  for (const row of jsonl.split('\n')) {
    let o
    try { o = JSON.parse(row) } catch { continue }
    if (o?.type !== 'user' || o.isMeta) continue
    const c = o.message?.content
    const text = typeof c === 'string' ? c : Array.isArray(c) ? c.filter(x => x?.type === 'text').map(x => x.text).join('\n') : ''
    if (text.startsWith('Base directory for this skill') || text.includes('<pasted_content')) continue
    if (wants(text)) out.push(...asks(text.trim()))
  }
  return out
}

export const BACKUP_ROOT = join(homedir(), 'ChapterHop-Backups')

const TR = { ı: 'i', ş: 's', ğ: 'g', ç: 'c', ö: 'o', ü: 'u' }
export const slug = title => title.toLocaleLowerCase('tr').replace(/[ışğçöü]/g, c => TR[c])
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'chat'

// Windows' own tar: Git's reads "C:" in a path as a remote host.
const TAR = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar'
function tar(...args) {
  const r = spawnSync(TAR, args, { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`tar: ${r.stderr || r.error?.message}`)
}

const files = path => statSync(path).isDirectory() ? readdirSync(path).flatMap(n => files(join(path, n))) : [path]

// Packs <uuid>.jsonl and its side folder <uuid>/ (subagents, tool results), unpacks the pack and compares
// every file; only a pack that matches takes the final name, so an earlier good one is never lost.
export function backup({ transcript, title, id, root = BACKUP_ROOT }) {
  const from = dirname(transcript)
  const uuid = basename(transcript, '.jsonl')
  const parts = [`${uuid}.jsonl`, uuid].filter(n => existsSync(join(from, n)))
  if (parts[0] !== `${uuid}.jsonl`) throw new Error(`no transcript: ${transcript}`)
  const dir = join(root, basename(from))
  mkdirSync(dir, { recursive: true })
  const target = join(dir, `${slug(title)}-${id.replace('local_', '').slice(0, 8)}.tar.gz`)
  const part = `${target}.part`
  const check = mkdtempSync(join(tmpdir(), 'chapterhop-'))
  try {
    tar('-czf', part, '-C', from, ...parts)
    tar('-xzf', part, '-C', check)
    for (const f of parts.flatMap(n => files(join(from, n)))) {
      const copy = join(check, f.slice(from.length))
      if (!existsSync(copy) || !readFileSync(f).equals(readFileSync(copy))) throw new Error(`backup differs from the original: ${f}`)
    }
    renameSync(part, target)
  } finally {
    rmSync(part, { force: true })
    rmSync(check, { recursive: true, force: true })
  }
  return target
}

// The app's own record of a chat maps its local_… id to the transcript.
function findSession(id) {
  const bases = [
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Claude-Data'),
    process.env.APPDATA && join(process.env.APPDATA, 'Claude'),
    join(homedir(), 'Library', 'Application Support', 'Claude'),
    join(homedir(), '.config', 'Claude'),
  ]
  for (const base of bases) {
    if (!base || !existsSync(base)) continue
    for (const store of [base, ...readdirSync(base).map(n => join(base, n))].map(p => join(p, 'claude-code-sessions'))) {
      if (!existsSync(store)) continue
      const hit = readdirSync(store, { recursive: true }).find(n => basename(n) === `${id}.json`)
      if (!hit) continue
      const { cliSessionId, title } = JSON.parse(readFileSync(join(store, hit), 'utf8'))
      const projects = join(homedir(), '.claude', 'projects')
      const dir = cliSessionId && readdirSync(projects).find(n => existsSync(join(projects, n, `${cliSessionId}.jsonl`)))
      if (dir) return { id, title: title ?? id, transcript: join(projects, dir, `${cliSessionId}.jsonl`) }
    }
  }
  throw new Error(`session not found: ${id}`)
}

export const DEFAULTS = { commit: false, claudeMd: false, archive: false, keep: 5 }
const CONFIG = join(homedir(), '.claude', 'chapterhop.json')

export function readConfig(path = CONFIG) {
  return { ...DEFAULTS, ...(existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}) }
}

export function setConfig(key, value, path = CONFIG) {
  if (!Object.hasOwn(DEFAULTS, key)) throw new Error(`unknown setting: ${key} (${Object.keys(DEFAULTS).join(', ')})`)
  const isNumber = key === 'keep'
  if (isNumber ? !/^([2-9]|[1-9]\d)$/.test(value) : !/^(on|off)$/.test(value)) {
    throw new Error(isNumber ? 'keep takes a number from 2 to 99' : `${key} takes on or off`)
  }
  const next = { ...readConfig(path), [key]: isNumber ? Number(value) : value === 'on' }
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`)
  return next
}

// .git/info/exclude is this clone's own ignore list: nothing in the repository changes.
export function exclude(project) {
  const git = spawnSync('git', ['-C', project, 'rev-parse', '--git-path', 'info/exclude'], { encoding: 'utf8' })
  if (git.status !== 0) return 'not a git repository'
  const ignored = () => spawnSync('git', ['-C', project, 'check-ignore', '-q', '.handoff/HANDOFF.md']).status === 0
  if (ignored()) return 'already ignored'
  const path = resolve(project, git.stdout.trim())
  mkdirSync(dirname(path), { recursive: true })
  const old = existsSync(path) ? readFileSync(path, 'utf8') : ''
  appendFileSync(path, `${old === '' || old.endsWith('\n') ? '' : '\n'}.handoff/\n`)
  // Ignore rules do not reach files git already tracks.
  return ignored() ? 'excluded' : 'still tracked by git'
}

function main([cmd, path, ...more]) {
  const text = () => path && existsSync(path) ? readFileSync(path, 'utf8') : ''
  if (cmd === 'size') {
    const n = tokens(text())
    console.log(n)
    return n > LIMIT ? 1 : 0
  }
  if (cmd === 'next') console.log(nextChapter(text()))
  else if (cmd === 'reminders') for (const r of reminders(text())) console.log(`- ${r.replace(/\s+/g, ' ')}`)
  else if (cmd === 'exclude' && path) console.log(exclude(path))
  else if (cmd === 'config') console.log(JSON.stringify(path ? setConfig(path, more[0]) : readConfig()))
  else if (cmd === 'backup' && path) {
    let code = 0
    for (const id of [path, ...more]) {
      try {
        console.log(`OK ${id} ${backup(findSession(id))}`)
      } catch (e) {
        console.log(`FAILED ${id} ${e.message}`)
        code = 1
      }
    }
    return code
  } else {
    console.error('usage: chapterhop.mjs size|next <HANDOFF.md> | reminders <session.jsonl> | exclude <project> | config [<key> <value>] | backup <session id>…')
    return 2
  }
  return 0
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
