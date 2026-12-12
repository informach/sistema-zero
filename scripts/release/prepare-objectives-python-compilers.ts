import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { canonicalJson, sha256Hex } from '../../packages/core/src/creations/content-fingerprint'
import { preparePythonPromotion } from '../../packages/studio-runtime/scripts/python-promotion-plan'

// Public, captured deployment metadata only. This command neither builds nor connects remotely.
const distributionSha256 = 'a85f29329ddcabbfe707fc0c1374801cedd82db0d0692263b9d44d934491a92c'
assert.equal(
  (await readFile('qualified/python-distribution-sha.txt', 'utf8')).trim(),
  distributionSha256,
)
assert.equal(
  (await readFile('qualified/source-sha.txt', 'utf8')).trim(),
  'be7ad3dde5f43765872c8f7f471306738123b82b',
)
await mkdir('metadata', { recursive: true })
for (const environment of ['staging', 'production'] as const) {
  const baseline = JSON.parse(
    await readFile(
      `scripts/release/objectives-python-compiler-baselines/${environment}.json`,
      'utf8',
    ),
  )
  const plan = await preparePythonPromotion({
    version: 1,
    purpose: 'source-analysis',
    environment,
    target: {
      accountId: 'bcc0f2d44140e05b69152cba326132f8',
      bucketName:
        environment === 'staging'
          ? 'sistemazero-studio-artifacts-staging'
          : 'sistemazero-studio-artifacts',
      runtimeOrigin: baseline.previewOrigin,
      parentOrigins: baseline.worker.parentOrigins,
    },
    distribution: {
      directory: resolve(`qualified/python/${distributionSha256}`),
      sha256: distributionSha256,
    },
    release: {
      profileId: 'python-objective-compiler',
      releaseId: '2026-12-12-1',
      capabilities: ['execute'],
    },
    baseline,
  })
  const after = plan.configuration
  assert.equal(after.worker.deployments.length, baseline.worker.deployments.length + 1)
  assert.deepEqual(after.worker.deployments.slice(0, -1), baseline.worker.deployments)
  assert.deepEqual(after.members.catalog.profiles.slice(0, -1), baseline.members.catalog.profiles)
  assert.deepEqual(after.members.catalog.releases.slice(0, -1), baseline.members.catalog.releases)
  assert.deepEqual(after.members.releases.slice(0, -1), baseline.members.releases)
  const policySha256 = await sha256Hex(canonicalJson(after.members))
  await writeFile(`metadata/${environment}-plan.json`, canonicalJson(plan))
  await writeFile(`metadata/${policySha256}.json`, canonicalJson(after.members))
  await writeFile(
    `metadata/${environment}-compiler-receipt.json`,
    JSON.stringify(
      {
        environment,
        productionMutated: false,
        distributionSha256,
        policySha256,
        planSha256: plan.planSha256,
        compiler: plan.deployment.release.manifestSha256,
        workerConfigurationSha256: plan.workerCatalog.sha256,
        originalRuntimeUnchanged: true,
        originalReleases: baseline.worker.deployments.length,
      },
      null,
      2,
    ),
  )
}
