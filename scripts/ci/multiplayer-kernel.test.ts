import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

interface Step {
  uses?: string
  run?: string
  with?: Record<string, unknown>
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
