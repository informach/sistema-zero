import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { prepareSsh } from './kids-journey-rollout.mjs'

assert.equal(process.env.GITHUB_ACTIONS, 'true')
const sql = await readFile(new URL('./objective-reference-catalogue.sql', import.meta.url), 'utf8')
const ssh = prepareSsh(process.env)
try {
  const cliEnv = { ...process.env, RAILWAY_API_TOKEN: process.env.RAILWAY_TOKEN }
  delete cliEnv.RAILWAY_TOKEN
  delete cliEnv.RAILWAY_SSH_PRIVATE_KEY
  delete cliEnv.RAILWAY_SSH_KNOWN_HOSTS
  const encoded = Buffer.from(sql).toString('base64')
  const response = execFileSync(
    'railway',
    [
      'ssh',
      '-p',
      '415d5a1c-5f75-432c-8445-b395d0977ce3',
      '-e',
      'f634cff6-aafb-4804-8b69-172fad4e946e',
      '-s',
      'Postgres',
      '-i',
      ssh.identity,
      '--',
      `printf %s '${encoded}' | base64 -d | psql -X -qAt -v ON_ERROR_STOP=1 -U postgres -d railway`,
    ],
    {
      env: cliEnv,
      encoding: 'utf8',
      timeout: 60000,
      maxBuffer: 16 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
    .replaceAll('\r', '')
    .replaceAll('\n', '')
  const start = response.indexOf('{'),
    end = response.lastIndexOf('}')
  assert(start >= 0 && end > start, 'Catalogue response unavailable')
  const snapshot = JSON.parse(response.slice(start, end + 1))
  assert(snapshot.version === 1 && snapshot.readOnly === true)
  assert(Array.isArray(snapshot.published) && Array.isArray(snapshot.drafts))
  assert(snapshot.published.length <= 100 && snapshot.drafts.length <= 100)
  await mkdir('output/objective-reference-catalogue', { recursive: true })
  await writeFile(
    'output/objective-reference-catalogue/staging-backup.json',
    JSON.stringify(snapshot),
  )
  console.log(
    JSON.stringify({
      readOnly: true,
      blocks: snapshot.published.length,
      drafts: snapshot.drafts.length,
    }),
  )
} finally {
  ssh.dispose()
}
