import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { requireStagingHead } from './staging-head.mjs'

const sha = 'a'.repeat(40)
const line = `${sha}\trefs/heads/staging\n`

test('reconsulta staging mesmo entre dois disparos da mesma execução', () => {
  let remote = line
  const git = () => remote
  requireStagingHead(sha, git)
  remote = line.replace(sha, 'b'.repeat(40))
  expect(() => requireStagingHead(sha, git)).toThrow('superada')
})

test('sem evidência única, staging permanece bloqueada', () => {
  for (const response of ['', line + line, line.replace('staging', 'main')])
    expect(() => requireStagingHead(sha, () => response)).toThrow()
  expect(() => requireStagingHead('staging', () => line)).toThrow()
  expect(() =>
    requireStagingHead(sha, () => {
      throw Error('offline')
    }),
  ).toThrow('Consulta')
})

test('falha na conferência impede o POST inclusive em if ! disparar', () => {
  const workflow = readFileSync('.github/workflows/ci.yml', 'utf8')
  const fn = workflow.slice(workflow.indexOf('          disparar() {')).split('\n          }')[0]
  expect(fn).toContain('serviceInstanceDeployV2')
  const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
  const result = spawnSync(
    shell,
    [
      '-c',
      `
    set -eu
    GITHUB_SHA=${sha}
    node() { echo "$1"; return 1; }
    gql() { echo POST >&2; }
    ${fn}
    }
    if ! disparar catalog; then echo bloqueado; fi
  `,
    ],
    { encoding: 'utf8' },
  )
  expect(result.status).toBe(0)
  expect(result.stdout.trim()).toBe('scripts/ci/staging-head.mjs\nbloqueado')
  expect(result.stderr).toBe('')
})
