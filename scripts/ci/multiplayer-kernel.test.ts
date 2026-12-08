import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

interface Step {
  uses?: string
  run?: string
  with?: Record<string, unknown>
  env?: Record<string, unknown>
}
interface Job {
  needs?: string[]
  if?: string
  steps: Step[]
}
const workflow = Bun.YAML.parse(
  readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8'),
) as { jobs: Record<string, Job> }
const jobs = workflow.jobs

test('um produtor confere o kernel antes de publicar os dois arquivos de teste', () => {
  const producer = jobs['multiplayer-kernel']!
  const build = producer.steps.findIndex((step) => step.run?.includes('verify:reproducibility'))
  const verify = producer.steps.findIndex((step) => step.run?.includes('qualified-kernel.ts'))
  const upload = producer.steps.findIndex((step) => step.uses === 'actions/upload-artifact@v4')
  expect(build).toBeGreaterThanOrEqual(0)
  expect(verify).toBeGreaterThan(build)
  expect(upload).toBeGreaterThan(verify)
  const output = producer.steps[upload]!.with!
  expect(output['include-hidden-files']).toBe(true)
  expect(output['if-no-files-found']).toBe('error')
  expect(output.overwrite).toBe(true)
  expect(String(output.path).trim().split('\n')).toEqual([
    '.cache/multiplayer-sim/multiplayer_sim.wasm',
    '.cache/multiplayer-sim/build-report.json',
  ])
})

test.each([
  'studio-e2e-chromium',
  'studio-e2e-firefox',
  'studio-e2e-firefox-webgl',
  'studio-e2e-webkit',
])('%s recebe o artefato da mesma revisão e o confere antes do navegador', (name) => {
  const consumer = jobs[name]!
  expect(consumer.needs).toContain('multiplayer-kernel')
  // biome-ignore lint/suspicious/noTemplateCurlyInString: Exact GitHub Actions expression, not JavaScript interpolation.
  expect(consumer.if).toBe('${{ !cancelled() }}')
  const download = consumer.steps.findIndex(
    (step) =>
      step.uses === 'actions/download-artifact@v4' &&
      String(step.with?.name).startsWith('multiplayer-kernel-'),
  )
  const verify = consumer.steps.findIndex((step) => step.run?.includes('qualified-kernel.ts'))
  const browser = consumer.steps.findIndex((step) =>
    step.run?.includes('bunx playwright test --project='),
  )
  expect(download).toBeGreaterThanOrEqual(0)
  expect(verify).toBeGreaterThan(download)
  expect(browser).toBeGreaterThan(verify)
  expect(consumer.steps[download]!.with).toMatchObject({
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Exact artifact name evaluated by GitHub Actions.
    name: 'multiplayer-kernel-${{ github.sha }}',
    path: '.cache/multiplayer-sim',
  })
})

test('o deploy depende também da produção do artefato qualificado', () => {
  expect(jobs['deploy-staging']!.needs).toContain('multiplayer-kernel')
})

test('a suíte principal recebe a mesma revisão e não prepara serviços após produtor reprovado', () => {
  // A parte do Multiplayer só começa com o produtor verde (sem `if`, o GitHub a pula); o `ci`
  // obrigatório também precisa dele e reprova explicitamente em qualquer outro resultado.
  const consumer = jobs['ci-multiplayer']!
  expect(consumer.needs).toEqual(['multiplayer-kernel'])
  expect(consumer.if).toBeUndefined()
  expect(jobs.ci!.needs).toContain('multiplayer-kernel')
  const download = consumer.steps.findIndex(
    (step) =>
      step.uses === 'actions/download-artifact@v4' &&
      String(step.with?.name).startsWith('multiplayer-kernel-'),
  )
  const run = consumer.steps.findIndex((step) =>
    step.run?.includes('scripts/multiplayer/test-kernel-suites.ts'),
  )
  expect(download).toBeGreaterThanOrEqual(0)
  expect(run).toBeGreaterThan(download)
  expect(consumer.steps[download]!.with).toMatchObject({
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Exact artifact name for the current revision.
    name: 'multiplayer-kernel-${{ github.sha }}',
    path: '.cache/multiplayer-sim',
  })
  expect(consumer.steps[run]!.env?.MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL).toBe('1')
  const gate = jobs.ci!.steps.find((step) => step.env?.KERNEL_RESULT !== undefined)
  if (!gate?.run) throw new Error('Barreira do produtor ausente.')
  const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
  for (const result of ['success', 'failure', 'cancelled', 'skipped', '']) {
    const child = spawnSync(shell, ['--noprofile', '--norc', '-c', gate.run], {
      env: { ...process.env, KERNEL_RESULT: result },
      encoding: 'utf8',
      timeout: 5000,
    })
    expect(child.error).toBeUndefined()
    expect(child.status === 0).toBe(result === 'success')
  }
})

test('a suíte do Estúdio recebe a mesma revisão antes dos testes que leem o kernel', () => {
  // O simulador, os adaptadores e as fixtures de autoria do Estúdio leem `.cache/multiplayer-sim`.
  const consumer = jobs['ci-estudio']!
  expect(consumer.needs).toEqual(['multiplayer-kernel'])
  expect(consumer.if).toBeUndefined()
  const download = consumer.steps.findIndex(
    (step) =>
      step.uses === 'actions/download-artifact@v4' &&
      String(step.with?.name).startsWith('multiplayer-kernel-'),
  )
  const run = consumer.steps.findIndex((step) =>
    step.run?.includes("bun run --filter '@sistemazero/studio' test"),
  )
  expect(download).toBeGreaterThanOrEqual(0)
  expect(run).toBeGreaterThan(download)
  expect(consumer.steps[download]!.with).toMatchObject({
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Exact artifact name for the current revision.
    name: 'multiplayer-kernel-${{ github.sha }}',
    path: '.cache/multiplayer-sim',
  })
})

test('o produtor confere o kernel versionado contra o build reproduzível antes de publicar', () => {
  const producer = jobs['multiplayer-kernel']!
  const verify = producer.steps.findIndex((step) => step.run?.includes('qualified-kernel.ts'))
  const committed = producer.steps.findIndex((step) =>
    step.run?.includes('scripts/multiplayer/committed-kernel.ts'),
  )
  expect(committed).toBe(verify)
  const run = producer.steps[committed]!.run!
  expect(run.indexOf('committed-kernel.ts')).toBeGreaterThan(run.indexOf('qualified-kernel.ts'))
})

test('as suítes do kernel e do cliente exigem o kernel qualificado e rodam os testes reais', () => {
  const runner = readFileSync(
    new URL('../multiplayer/test-kernel-suites.ts', import.meta.url),
    'utf8',
  )
  expect(runner).toContain("if (requiredQualified !== '1') await buildKernel(true)")
  expect(runner.indexOf('await readQualifiedKernel()')).toBeLessThan(
    runner.indexOf("'packages/multiplayer-sim/tests'"),
  )
  expect(runner).toContain("'packages/multiplayer-client/tests'")
  expect(runner).toContain('test:contracts')
  expect(runner).toContain('test:parity')
  expect(runner).not.toContain('--pass-with-no-tests')
})
