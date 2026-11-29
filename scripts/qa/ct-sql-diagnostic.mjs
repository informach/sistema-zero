import assert from 'node:assert/strict'
import { spawn, spawnSync, execFileSync } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import fs from 'node:fs/promises'
import dns from 'node:dns/promises'
import { resolve } from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Disposable SQL diagnostics run only in GitHub')
const base = '441ab0a258441b7f54bd2a81f59e95feba568add'
assert.equal(execFileSync('git', ['diff', '--name-only', base, 'HEAD', '--', 'packages', 'scripts/ci', '.railway'], { encoding: 'utf8' }).trim(), '')
const folder = resolve('.cache/ct-sql')
await fs.mkdir(folder, { recursive: true })
const results = []
const cases = [
  { id: 'solo', host: 'localhost', db: 'arquipelago_test_ct_solo', path: './tests/db/obra-estendida.test.ts' },
  { id: 'suite', host: 'localhost', db: 'arquipelago_test_ct_all', path: './tests/db' },
  { id: 'suite-ipv4', host: '127.0.0.1', db: 'arquipelago_test_ct_ipv4', path: './tests/db' },
]
for (const item of cases) {
  assert.match(item.db, /^arquipelago_test_ct_[a-z]+$/)
  const args = ['-h', '127.0.0.1', '-p', '55432', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1']
  const env = { ...process.env, PGPASSWORD: 'postgres' }
  const create = spawnSync('psql', [...args, '-c', 'CREATE DATABASE ' + item.db], { encoding: 'utf8', env })
  assert.equal(create.status, 0, create.stderr)
  const output = createWriteStream(folder + '/' + item.id + '.log')
  const activity = createWriteStream(folder + '/' + item.id + '-activity.log')
  const start = Date.now()
  const child = spawn('bun', ['--no-env-file', 'test', item.path], {
    cwd: resolve('packages/arquipelago-api'),
    env: { ...process.env, TEST_DATABASE_URL: 'postgres://postgres:postgres@' + item.host + ':55432/' + item.db },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stdout.pipe(output, { end: false })
  child.stderr.pipe(output, { end: false })
  const timer = setInterval(() => {
    const query = "select json_build_object('at', clock_timestamp(), 'pid', pid, 'state', state, 'waitType', wait_event_type, 'wait', wait_event, 'blockedBy', pg_blocking_pids(pid), 'query', left(query, 300)) from pg_stat_activity where datname='" + item.db + "' and backend_type='client backend'"
    const r = spawnSync('psql', [...args, '-At', '-c', query], { encoding: 'utf8', env, timeout: 2000 })
    activity.write(r.stdout || r.stderr || 'no activity\n')
  }, 500)
  const limit = setTimeout(() => child.kill('SIGTERM'), 120000)
  const code = await new Promise((done, reject) => { child.once('close', done); child.once('error', reject) })
  clearTimeout(limit)
  clearInterval(timer)
  await Promise.all([new Promise(done => output.end(done)), new Promise(done => activity.end(done))])
  results.push({ ...item, code, elapsedMs: Date.now() - start, normalBunTimeoutPreserved: true })
  console.log(JSON.stringify(results.at(-1)))
}
const receipt = { at: new Date().toISOString(), source: base, diagnosticsOnly: true, disposableOnly: true,
  localhost: await dns.lookup('localhost', { all: true }), results }
await fs.writeFile(folder + '/receipt.json', JSON.stringify(receipt, null, 2) + '\n')
assert.ok(results.every(item => item.code === 0), 'SQL failure reproduced; inspect activity logs')
