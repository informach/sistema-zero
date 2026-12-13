import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

type Step = {
  name?: string
  if?: string
  id?: string
  uses?: string
  run?: string
  env?: Record<string, string>
  with?: Record<string, string>
}
const workflow = (name: string) =>
  Bun.YAML.parse(readFileSync(`.github/workflows/${name}.yml`, 'utf8')) as {
    jobs: Record<string, { if?: string; steps: Step[] }>
  }

test('isolated qualification requires the same actual SDK image job as staging publication', () => {
  const { steps } = workflow('deploy-qualified-runtime').jobs.release!
  const proof = steps.find((step) => step.id === 'sdk')
  expect(proof?.if).toBe("inputs.target == 'qualification'")
  expect(proof?.env?.RUNTIME_TARGET).toBe('staging')
  expect(proof?.run).toContain('node scripts/ci/python-release-source.mjs')
  expect(proof?.run).toContain('python-distribution-sha.txt')
  expect(proof?.run).toContain('d.distributionSha256')
})

test('both staging SDK publication paths use the Node bundle required by native remote R2', () => {
  const { steps } = workflow('deploy-qualified-runtime').jobs.release!
  const bundle = steps.findIndex((step) =>
    step.run?.startsWith(
      'bun build packages/studio-runtime/scripts/publish-objectives-python-runtime.ts',
    ),
  )
  expect(bundle).toBeGreaterThan(0)
  expect(steps[bundle]!.if).toContain("inputs.target == 'qualification'")
  expect(steps[bundle]!.if).toContain("inputs.target == 'staging'")
  expect(steps[bundle]!.run).toContain('--target=node --external wrangler')
  const publishers = steps.filter(
    (step) =>
      step.name?.startsWith('Publicar o SDK, marcador') ||
      step.name?.startsWith('Disponibilizar somente o SDK qualificado'),
  )
  expect(publishers).toHaveLength(2)
  for (const step of publishers) {
    expect(steps.indexOf(step)).toBeGreaterThan(bundle)
    expect(step.run).toContain(
      'node packages/studio-runtime/.publish-objectives-python-runtime.mjs',
    )
    expect(step.run).not.toContain(
      'bun --no-env-file packages/studio-runtime/scripts/publish-objectives-python-runtime.ts',
    )
  }
})

test('staging publishes the pinned qualified SDK before changing the Worker; production retains its main gate', () => {
  const { steps } = workflow('deploy-qualified-runtime').jobs.release!
  const proof = steps.findIndex((step) => step.id === 'staging_sdk')
  const sdk = steps.findIndex((step) => step.name?.startsWith('Publicar o SDK, marcador'))
  const activate = steps.findIndex((step) => step.name?.startsWith('Publicar sem reconstruir'))
  expect(proof).toBeGreaterThan(0)
  expect(sdk).toBeGreaterThan(proof)
  expect(activate).toBeGreaterThan(sdk)
  expect(steps[proof]!.if).toBe("inputs.target == 'staging'")
  expect(steps[sdk]!.if).toBe("inputs.target == 'staging'")
  expect(steps[sdk]!.env?.QUALIFICATION_SHA).toBe(`\${{ steps.staging_sdk.outputs.sha }}`)
  expect(steps[sdk]!.env?.QUALIFICATION_RUN).toBe(`\${{ steps.staging_sdk.outputs.run }}`)
  const pinnedDownload = steps.find((step) => step.with?.path === 'qualified/public')
  expect(pinnedDownload?.with?.['run-id']).toBe(`\${{ steps.staging_sdk.outputs.run }}`)
  expect(pinnedDownload?.if).toContain("inputs.target == 'staging'")
  expect(workflow('publish-objectives-python').jobs.publish!.if).toBe(
    "github.ref == 'refs/heads/main'",
  )
})

test('the selected staging catalog and Members policy are exactly those produced by the qualified SDK plan', () => {
  const descriptor = JSON.parse(
    readFileSync('scripts/release/objectives-python-staging.json', 'utf8'),
  )
  const candidate = JSON.parse(
    readFileSync('scripts/release/objectives-python-candidate.json', 'utf8'),
  )
  expect(descriptor.environment).toBe('staging')
  expect(descriptor.qualificationRun).toBe(candidate.qualificationRun)
  expect(descriptor.qualifiedSource).toBe(candidate.qualifiedSource)
  const config = JSON.parse(readFileSync('packages/studio-runtime/wrangler.jsonc', 'utf8'))
  expect(config.env.staging.vars.STUDIO_PYTHON_DISTRIBUTIONS_SHA256).toBe(descriptor.afterSha256)
  const bytes = readFileSync(
    `packages/members/src/infrastructure/config/studio-authoring-catalogs/${descriptor.afterPolicySha256}.json`,
  )
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(descriptor.afterPolicySha256)
})
