import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { canonicalJson, sha256Hex } from '../../packages/core/src/creations/content-fingerprint'
import { preparePythonPromotion } from '../../packages/studio-runtime/scripts/python-promotion-plan'

// No credentials or publication. Immutable SDK bytes are verified by the promotion
// factory; the workflow first proves the successful native qualification source.
assert.equal(process.env.GITHUB_ACTIONS, 'true')
const source = (await readFile('qualified/public/source-sha.txt', 'utf8')).trim()
const distributionSha256 = (
  await readFile('qualified/public/python-distribution-sha.txt', 'utf8')
).trim()
assert.equal(source, process.env.QUALIFICATION_SHA)
assert(/^[a-f0-9]{64}$/.test(distributionSha256))
await mkdir('output/python-runtime-promotion', { recursive: true })
// A identidade de cada ambiente vem da tabela revisada (a mesma que o deploy confere).
const releases: Record<
  'staging' | 'production',
  {
    releaseId: string
    schoolOrigin?: string
    multiplayer?: true
    multiplayerPgzero?: true
    multiplayerPygame?: true
    multiplayerRaylib2d?: true
    multiplayerRaylib3d?: true
    beforePolicySha256: string
  }
> = JSON.parse(await readFile('scripts/release/objectives-python-releases.json', 'utf8'))
assert.deepEqual(Object.keys(releases).sort(), ['production', 'staging'])
// Um SDK qualificado serve a um ambiente por vez: o publicador prepara sÃ³ o prÃ³prio alvo
// (RUNTIME_TARGET) e o workflow de preparaÃ§Ã£o escolhe os ambientes. Sem nenhum dos dois,
// os dois ambientes, como antes.
const requested = (
  process.env.RUNTIME_TARGET ||
  process.env.PYTHON_PROMOTION_ENVIRONMENTS ||
  'staging,production'
)
  .split(',')
  .map((value) => value.trim())
const environments = (['staging', 'production'] as const).filter((environment) =>
  requested.includes(environment),
)
assert(environments.length > 0 && environments.length === requested.length, 'Ambiente invÃ¡lido')
for (const environment of environments) {
  const entry = releases[environment]
  assert(/^[a-f0-9]{64}$/.test(entry.beforePolicySha256))
  assert([undefined, true].includes(entry.multiplayer))
  assert([undefined, true].includes(entry.multiplayerPgzero))
  assert([undefined, true].includes(entry.multiplayerPygame))
  assert([undefined, true].includes(entry.multiplayerRaylib2d))
  assert([undefined, true].includes(entry.multiplayerRaylib3d))
  const baseline = JSON.parse(
    await readFile(`scripts/release/objectives-python-baselines/${environment}.json`, 'utf8'),
  )
  const previous = baseline.worker.deployments.find(
    (item: { status: string; deployment: { release: { profileId: string } } }) =>
      item.status === 'active' && item.deployment.release.profileId === 'python-browser',
  )
  assert(previous)
  if (entry.schoolOrigin !== undefined) {
    assert(['staging', 'production'].includes(environment))
    assert.equal(
      entry.schoolOrigin,
      environment === 'staging'
        ? 'https://escola-staging.up.railway.app'
        : 'https://escola-production-05542496.up.railway.app',
    )
  }
  const plan = await preparePythonPromotion({
    version: 1,
    environment,
    target: {
      accountId: 'bcc0f2d44140e05b69152cba326132f8',
      bucketName:
        environment === 'staging'
          ? 'sistemazero-studio-artifacts-staging'
          : 'sistemazero-studio-artifacts',
      runtimeOrigin: baseline.previewOrigin,
      parentOrigins: entry.schoolOrigin
        ? [...new Set([...baseline.worker.parentOrigins, entry.schoolOrigin])]
        : baseline.worker.parentOrigins,
    },
    distribution: {
      directory: resolve(`qualified/public/python/${distributionSha256}`),
      sha256: distributionSha256,
    },
    release: {
      profileId: 'python-browser',
      releaseId: entry.releaseId,
      capabilities: previous.deployment.release.manifest.capabilities,
      ...(entry.multiplayer ? { multiplayer: true as const } : {}),
      ...(entry.multiplayerPgzero ? { multiplayerPgzero: true as const } : {}),
      ...(entry.multiplayerPygame ? { multiplayerPygame: true as const } : {}),
      ...(entry.multiplayerRaylib2d ? { multiplayerRaylib2d: true as const } : {}),
      ...(entry.multiplayerRaylib3d ? { multiplayerRaylib3d: true as const } : {}),
    },
    baseline,
  })
  const root = 'output/python-runtime-promotion'
  const beforeSha256 = await sha256Hex(canonicalJson(baseline.worker))
  // The Members selector hashes the exact formatted file, not its semantic JSON.
  // Format before hashing, using the same locked Biome that CI requires.
  const formatter = spawnSync(
    process.execPath,
    [
      'node_modules/@biomejs/biome/bin/biome',
      'format',
      '--stdin-file-path=packages/members/src/infrastructure/config/studio-authoring-catalogs/release.json',
    ],
    {
      input: JSON.stringify(plan.configuration.members, null, 2),
      encoding: 'utf8',
      maxBuffer: 4_000_000,
      timeout: 30_000,
    },
  )
  assert.equal(formatter.status, 0, 'Policy formatting failed')
  const policyBytes = formatter.stdout
  assert.equal(canonicalJson(JSON.parse(policyBytes)), canonicalJson(plan.configuration.members))
  const afterPolicySha256 = await sha256Hex(policyBytes)
  const beforePolicySha256 = entry.beforePolicySha256
  const previousPolicy = await readFile(
    `packages/members/src/infrastructure/config/studio-authoring-catalogs/${beforePolicySha256}.json`,
    'utf8',
  )
  assert.equal(await sha256Hex(previousPolicy), beforePolicySha256)
  assert.equal(canonicalJson(JSON.parse(previousPolicy)), canonicalJson(baseline.members))
  const descriptor = {
    version: 1,
    environment,
    qualificationRun: process.env.QUALIFICATION_RUN,
    qualifiedSource: source,
    beforeSha256,
    afterSha256: plan.workerCatalog.sha256,
    beforePolicySha256,
    afterPolicySha256,
    previousRuntimeSha256: previous.deployment.release.manifestSha256,
    runtimeManifestSha256: plan.deployment.release.manifestSha256,
    distributionSha256,
    markerSha256: plan.markerSha256,
    planSha256: plan.planSha256,
  }
  await writeFile(
    `${root}/${environment}-descriptor.json`,
    `${JSON.stringify(descriptor, null, 2)}\n`,
  )
  await writeFile(`${root}/${environment}-plan.json`, canonicalJson(plan))
  await writeFile(`${root}/${beforeSha256}.json`, canonicalJson(baseline.worker))
  await writeFile(
    `${root}/${plan.workerCatalog.sha256}.json`,
    canonicalJson(plan.configuration.worker),
  )
  await writeFile(`${root}/${afterPolicySha256}.json`, policyBytes)
  console.log(JSON.stringify(descriptor))
}
