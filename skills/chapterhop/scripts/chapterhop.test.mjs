import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { DEFAULTS, backup, exclude, nextChapter, readConfig, reminders, setConfig, slug, tokens } from './chapterhop.mjs'

const script = fileURLToPath(new URL('./chapterhop.mjs', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' })
const temp = () => mkdtempSync(join(tmpdir(), 'chapterhop-test-'))
const file = text => {
  const p = join(temp(), 'HANDOFF.md')
  writeFileSync(p, text)
  return p
}

test('tokens is characters over four, rounded up', () => {
  assert.equal(tokens('a'.repeat(32001)), 8001)
  assert.equal(tokens(''), 0)
})

test('nextChapter counts only the Chapters list', () => {
  assert.equal(nextChapter(''), 1)
  assert.equal(nextChapter('# X\n## Chapters\n- 1 · Setup · a\n- 2 · Tests · b\n- Archived chats: x\n## Project\n- 9 · other\n'), 3)
  assert.equal(nextChapter('## Chapters\n| 1 | A |\n| 4 | B |\n'), 5)
  assert.equal(nextChapter('## Project\n- 7 · no\n'), 1)
})

test('size exits 1 above 8000 tokens, 0 at the limit', () => {
  const over = run('size', file('a'.repeat(32001)))
  assert.equal(over.status, 1)
  assert.equal(over.stdout.trim(), '8001')
  assert.equal(run('size', file('a'.repeat(32000))).status, 0)
})

test('next prints 1 when the file is missing; an unknown command exits 2', () => {
  assert.equal(run('next', join(temp(), 'none', 'HANDOFF.md')).stdout.trim(), '1')
  assert.equal(run('nope').status, 2)
})

test('reminders keeps the user\'s own words, in English and Turkish, in capitals too', () => {
  const user = content => JSON.stringify({ type: 'user', message: { role: 'user', content } })
  const jsonl = [
    user('Don’t forget: chart 3 uses old data.'),
    user([{ type: 'text', text: 'REMIND ME to email the client on Friday' }]),
    user('Cuma günü bana HATIRLAT'),
    user([{ type: 'tool_result', content: 'remind me, says a log' }]),
    JSON.stringify({ type: 'user', isMeta: true, message: { content: 'remind me' } }),
    user('fix the report'),
    JSON.stringify({ type: 'assistant', message: { content: 'remind me' } }),
    'broken line',
  ].join('\n')
  assert.deepEqual(reminders(jsonl), ['Don’t forget: chart 3 uses old data.', 'REMIND ME to email the client on Friday', 'Cuma günü bana HATIRLAT'])
})

test('settings start off, change one at a time and refuse bad values', () => {
  const path = join(temp(), 'sub', 'chapterhop.json')
  assert.deepEqual(readConfig(path), DEFAULTS)
  assert.deepEqual([DEFAULTS.commit, DEFAULTS.claudeMd, DEFAULTS.archive], [false, false, false])
  setConfig('archive', 'on', path)
  assert.deepEqual(setConfig('keep', '8', path), { ...DEFAULTS, archive: true, keep: 8 })
  for (const [k, v] of [['keep', '1'], ['keep', 'x'], ['commit', 'yes'], ['commit', undefined], ['toString', 'on']]) assert.throws(() => setConfig(k, v, path))
  assert.deepEqual(readConfig(path), { ...DEFAULTS, archive: true, keep: 8 })
})

test('exclude hides .handoff/ once, without touching the repository', () => {
  const dir = temp()
  assert.equal(exclude(dir), 'not a git repository')
  spawnSync('git', ['init', '-q', dir])
  assert.equal(exclude(dir), 'excluded')
  assert.equal(exclude(dir), 'already ignored')
  assert.equal(readFileSync(join(dir, '.git', 'info', 'exclude'), 'utf8').match(/^\.handoff\/$/gm).length, 1)
  assert.ok(!existsSync(join(dir, '.gitignore')))
})

test('slug makes a readable ASCII name', () => {
  assert.equal(slug('My App · chapter 3 · Ödeme ekranı'), 'my-app-chapter-3-odeme-ekrani')
  assert.equal(slug('会話'), 'chat')
})

test('backup packs the transcript with its side folder; a missing transcript leaves nothing behind', () => {
  const base = temp()
  const from = join(base, 'C--Project')
  mkdirSync(join(from, 'u1', 'subagents'), { recursive: true })
  writeFileSync(join(from, 'u1.jsonl'), 'line\n')
  writeFileSync(join(from, 'u1', 'subagents', 'a.jsonl'), 'sub')
  const root = join(base, 'backups')
  const out = backup({ transcript: join(from, 'u1.jsonl'), title: 'App · chapter 1', id: 'local_12345678-aaaa', root })
  assert.equal(out, join(root, 'C--Project', 'app-chapter-1-12345678.tar.gz'))
  assert.throws(() => backup({ transcript: join(from, 'none.jsonl'), title: 'x', id: 'local_9', root }), /no transcript/)
  assert.deepEqual(readdirSync(join(root, 'C--Project')), ['app-chapter-1-12345678.tar.gz'])
})

test('reminders finds a request at the end of a long message', () => {
  const content = `${'Long text. '.repeat(100)}Don't forget: rename it. Thanks.`
  assert.deepEqual(reminders(JSON.stringify({ type: 'user', message: { content } })), ["Don't forget: rename it."])
})
