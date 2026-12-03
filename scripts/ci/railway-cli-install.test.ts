import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function installScript() {
  const action: unknown = Bun.YAML.parse(
    readFileSync('.github/actions/setup-railway/action.yml', 'utf8'),
  )
  if (!record(action) || !record(action.runs) || !Array.isArray(action.runs.steps))
    throw new Error('Ação inválida.')
  for (const step of action.runs.steps)
    if (record(step) && step.name === 'Instalar CLI compatível' && typeof step.run === 'string')
      return step.run
  throw new Error('Instalador ausente.')
}

test.each([
  'download-error',
  'corrupted-archive',
  'unsupported-runner',
] as const)('instalador real não extrai ou publica executável sem download íntegro: %s', (scenario) => {
  const owned = mkdtempSync(join(tmpdir(), 'sz-railway-cli-test-')),
    pathFile = join(owned, 'github-path'),
    traceFile = join(owned, 'trace')
  if (!resolve(owned).startsWith(`${resolve(tmpdir())}${sep}`)) throw new Error('Alvo fora de tmp.')
  writeFileSync(pathFile, '')
  writeFileSync(traceFile, '')
  try {
    const result = spawnSync(
      process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash',
      [
        '--noprofile',
        '--norc',
        '-c',
        `
          gh() {
            printf 'download\n' >> "$TRACE_FILE"
            if [[ "$SCENARIO" == download-error ]]; then return 23; fi
            printf 'corrupted bytes'
          }
          tar() { printf 'extract\n' >> "$TRACE_FILE"; return 0; }
          ${installScript()}
        `,
      ],
      {
        encoding: 'utf8',
        env: {
          ...process.env,
          GH_TOKEN: 'synthetic-unusable',
          SCENARIO: scenario,
          RUNNER_OS: scenario === 'unsupported-runner' ? 'Windows' : 'Linux',
          RUNNER_ARCH: 'X64',
          RUNNER_TEMP: owned.replaceAll('\\', '/'),
          GITHUB_PATH: pathFile.replaceAll('\\', '/'),
          TRACE_FILE: traceFile.replaceAll('\\', '/'),
        },
      },
    )
    expect(result.error).toBeUndefined()
    expect(result.status).not.toBe(0)
    expect(readFileSync(pathFile, 'utf8')).toBe('')
    const trace = readFileSync(traceFile, 'utf8')
    expect(trace).not.toContain('extract')
    if (scenario === 'unsupported-runner') expect(trace).toBe('')
    if (scenario === 'corrupted-archive') {
      expect(trace).toBe('download\n')
      expect(result.stdout).toContain('FAILED')
    }
    if (scenario === 'download-error') expect(result.status).toBe(23)
  } finally {
    rmSync(owned, { recursive: true })
  }
})
