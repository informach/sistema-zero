import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const studio = fileURLToPath(new URL('../../packages/studio/', import.meta.url))
const helper = fileURLToPath(new URL('./studio-webkit.mjs', import.meta.url))
const cli = fileURLToPath(
  new URL('../../packages/studio/node_modules/@playwright/test/cli.js', import.meta.url),
)
function collect(program: string, args: string[], cwd: string, group?: string) {
  const result = spawnSync('node', [program, ...args], {
    cwd,
    env: { ...process.env, TEST_GROUP: group },
    encoding: 'utf8',
    timeout: 30000,
    windowsHide: true,
  })
  if (result.error || result.status !== 0) throw new Error(result.error?.message ?? result.stderr)
  return result.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('[webkit]'))
}

test('real Playwright discovery has no dropped or duplicated case between the required partitions', () => {
  const canonical = collect(cli, ['test', '--project=webkit', '--list'], studio)
  const native = collect(helper, ['--list'], root, 'native')
  const general = collect(helper, ['--list'], root, 'general')
  expect(native.length).toBeGreaterThan(0)
  expect(general.length).toBeGreaterThan(0)
  expect(new Set([...native, ...general]).size).toBe(native.length + general.length)
  expect([...native, ...general].sort()).toEqual(canonical.sort())
}, 90000)

test('the existing required check runs the real shell and fails for any unsuccessful matrix result', () => {
  const workflow = Bun.YAML.parse(
    readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8'),
  ) as {
    jobs: Record<
      string,
      { needs?: string[]; steps: { env?: Record<string, unknown>; run?: string }[] }
    >
  }
  const gate = workflow.jobs['studio-e2e-webkit']
  expect(gate?.needs).toEqual(['studio-e2e-webkit-suite'])
  expect(workflow.jobs['deploy-staging']?.needs).toContain('studio-e2e-webkit')
  const script = gate?.steps.find((step) => step.env?.WEBKIT_RESULT !== undefined)?.run
  if (!script) throw new Error('Missing required aggregate gate')
  const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
  for (const state of ['success', 'failure', 'cancelled', 'skipped', '']) {
    const result = spawnSync(shell, ['--noprofile', '--norc', '-c', script], {
      cwd: root,
      env: { ...process.env, WEBKIT_RESULT: state },
      encoding: 'utf8',
      timeout: 5000,
      windowsHide: true,
    })
    expect(result.error).toBeUndefined()
    expect(result.status === 0).toBe(state === 'success')
  }
})
