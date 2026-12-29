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

const sha256 = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex')
const policyFile = (sha: string) =>
  readFileSync(`packages/members/src/infrastructure/config/studio-authoring-catalogs/${sha}.json`)

test('the reviewed releases pin both environments to the same qualified image and SDK', () => {
  const releases = JSON.parse(
    readFileSync('scripts/release/objectives-python-releases.json', 'utf8'),
  )
  expect(Object.keys(releases).sort()).toEqual(['production', 'staging'])
  const staging = JSON.parse(readFileSync('scripts/release/objectives-python-staging.json', 'utf8'))
  const production = JSON.parse(
    readFileSync('scripts/release/objectives-python-production.json', 'utf8'),
  )
  const worker = JSON.parse(readFileSync('packages/studio-runtime/wrangler.jsonc', 'utf8'))
  expect(releases.production).toEqual({
    releaseId: '2026-12-28-multiplayer-raylib-1',
    schoolOrigin: 'https://escola-production-05542496.up.railway.app',
    multiplayer: true,
    multiplayerPgzero: true,
    multiplayerPygame: true,
    multiplayerRaylib2d: true,
    multiplayerRaylib3d: true,
    beforePolicySha256: '1d2224e29fd44e80811c276ba597807017b43b3541d8763a74808719e839c38d',
  })
  expect(production.environment).toBe('production')
  expect(production.beforePolicySha256).toBe(releases.production.beforePolicySha256)
  expect(production.qualificationRun).toBe('52366301479')
  expect(production.qualifiedSource).toBe('85b10e150b80401de9fcf0d11c1266f75ad3c54f')
  expect(production.qualificationRun).toBe(staging.qualificationRun)
  expect(production.qualifiedSource).toBe(staging.qualifiedSource)
  expect(production.distributionSha256).toMatch(/^[0-9a-f]{64}$/)
  expect(production.distributionSha256).toBe(staging.distributionSha256)
  expect(worker.vars.STUDIO_PYTHON_DISTRIBUTIONS_SHA256).toBe(production.afterSha256)
  expect(sha256(policyFile(production.afterPolicySha256))).toBe(production.afterPolicySha256)
  expect(releases.staging.schoolOrigin).toBe('https://escola-staging.up.railway.app')
  expect(releases.staging.releaseId).not.toBe(releases.production.releaseId)
  expect(releases.staging.multiplayer).toBe(true)
  for (const entry of Object.values(releases) as { beforePolicySha256: string }[])
    expect(sha256(policyFile(entry.beforePolicySha256))).toBe(entry.beforePolicySha256)
})

test('the staging baseline is the state selected now, or the one the committed plan replaces', async () => {
  // Sem dependÃªncias: roda antes do `bun install` no workflow do deploy.
  const { canonicalJson } = await import('../../packages/core/src/creations/content-fingerprint')
  const descriptor = JSON.parse(
    readFileSync('scripts/release/objectives-python-staging.json', 'utf8'),
  )
  const entry = JSON.parse(
    readFileSync('scripts/release/objectives-python-releases.json', 'utf8'),
  ).staging
  const baseline = JSON.parse(
    readFileSync('scripts/release/objectives-python-baselines/staging.json', 'utf8'),
  )
  const workerSha256 = sha256(canonicalJson(baseline.worker))
  const policy = policyFile(entry.beforePolicySha256)
  expect(canonicalJson(JSON.parse(policy.toString('utf8')))).toBe(canonicalJson(baseline.members))
  // Antes de o plano novo entrar, a baseline Ã© o que o descritor atual selecionou; depois,
  // Ã© o "antes" do descritor novo. Qualquer outra combinaÃ§Ã£o mistura estados.
  const pending =
    descriptor.afterSha256 === workerSha256 &&
    descriptor.afterPolicySha256 === entry.beforePolicySha256
  const committed =
    descriptor.beforeSha256 === workerSha256 &&
    descriptor.beforePolicySha256 === entry.beforePolicySha256
  expect(pending || committed).toBe(true)
  const active = baseline.worker.deployments.filter(
    (item: { status: string; deployment: { release: { profileId: string } } }) =>
      item.status === 'active' && item.deployment.release.profileId === 'python-browser',
  )
  expect(active).toHaveLength(1)
  expect(active[0].deployment.release.releaseId).not.toBe(entry.releaseId)
  if (committed)
    expect(descriptor.previousRuntimeSha256).toBe(active[0].deployment.release.manifestSha256)
  const catalog = new Set(
    baseline.members.catalog.releases.map(
      (release: { manifestSha256: string }) => release.manifestSha256,
    ),
  )
  for (const host of baseline.hosts) {
    expect(catalog.has(host.runtime.manifestSha256)).toBe(true)
    expect(host.origin).toBe(baseline.previewOrigin)
  }
})
