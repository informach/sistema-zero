/** GitHub only: actual HTTP registry before/after the composition refactor. */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

if (process.env.GITHUB_ACTIONS !== 'true') throw Error('Run this proof in GitHub Actions.')
const path = 'packages/members/src/interfaces/http/server.ts'
const current = readFileSync(path)
const previous = execFileSync('git', ['show', `a33ffe5f1144091a39003b087f627cb740a7d40e:${path}`])
const command = `
const { buildApp } = await import('./packages/members/tests/helpers.ts');
const { app } = buildApp();
const rows = app.routes.map(r => ({
  method: r.method, path: r.path,
  hooks: Object.fromEntries(Object.entries(r.hooks ?? {}).map(([key, value]) =>
    [key, Array.isArray(value) ? value.length : Number(value != null)]))
}));
console.log('REGISTRY=' + JSON.stringify(rows));
`
function capture() {
  const output = execFileSync(process.execPath, ['--no-env-file', '-e', command], {
    encoding: 'utf8',
    maxBuffer: 2_000_000,
  })
  const line = output.split('\n').find((l) => l.startsWith('REGISTRY='))
  if (!line) throw Error('Registry missing.')
  return JSON.parse(line.slice('REGISTRY='.length))
}
let before
try {
  writeFileSync(path, previous)
  before = capture()
} finally {
  writeFileSync(path, current)
}
const after = capture()
if (JSON.stringify(before) !== JSON.stringify(after)) throw Error('HTTP registry changed.')
if (!after.some((r) => r.path.endsWith('/molda-submission') && r.method === 'POST'))
  throw Error('Molda submission route missing.')
console.log(
  JSON.stringify({
    routeCount: after.length,
    sha256: createHash('sha256').update(JSON.stringify(after)).digest('hex'),
    sameOrderAndHooks: true,
  }),
)
