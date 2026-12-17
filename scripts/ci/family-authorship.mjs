import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { familyAuthorshipSql } from './family-authorship-plan.mjs'
import { prepareSsh } from './kids-journey-rollout.mjs'

assert.equal(process.env.GITHUB_ACTIONS, 'true')
assert.equal(process.env.GITHUB_REPOSITORY, 'informach/sistema-zero')
const oneOffRef = 'refs/heads/repair/staging-mural-20261217-690c1680'
assert(
  [
    'refs/heads/verify/staging-family-authorship-20261217',
    'refs/heads/staging',
    oneOffRef,
  ].includes(process.env.GITHUB_REF),
)
const repair = process.argv[2] === '--repair-reviewed-staging-batch'
if (repair) {
  assert.equal(process.env.GITHUB_REF, oneOffRef)
  assert.equal(process.env.GITHUB_EVENT_NAME, 'push')
  assert.equal(process.env.GITHUB_RUN_ATTEMPT, '1')
  assert.equal(process.env.FIRST_PUSH, 'true')
}
// Conferência de staging #50153450571. Qualquer mudança no lote impede a gravação.
const sql = await familyAuthorshipSql(
  repair
    ? { count: 16, digest: '690c168050e1b91c6a40ada22d187c35e8a0a9fc944f4121130ef7dec74f02d5' }
    : undefined,
)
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
  assert(start >= 0 && end > start, 'Resumo indisponível')
  const { digest, ...totals } = JSON.parse(response.slice(start, end + 1))
  assert(Object.values(totals).every((v) => Number.isSafeInteger(v) && v >= 0))
  if (repair) assert.equal(totals.repaired, 16)
  else assert(digest === null || /^[a-f0-9]{64}$/.test(digest))
  console.log('MURAL_TOTALS', JSON.stringify({ ...totals, digest }))
} catch (error) {
  const code = error?.stderr?.toString().match(/(?:ERROR|FATAL):[^\n]*/)?.[0] ?? ''
  const reason = [
    'MURAL_BATCH_CHANGED',
    'MURAL_WRITE_CONFLICT',
    'MURAL_POSTCONDITION',
    'does not exist',
    'permission denied',
    'statement timeout',
    'syntax error',
  ].find((x) => code.includes(x))
  throw new Error(reason ?? 'Conferência indisponível')
} finally {
  ssh.dispose()
}
