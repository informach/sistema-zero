import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const selector = 'STUDIO_PYTHON_DISTRIBUTIONS_SHA256'
const sha = /^[a-f0-9]{64}$/
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

/** Promote one public SDK, retaining every old deployment's immutable bytes.
 * Retired releases continue serving saved projects. Only the reviewed active
 * release of this same profile may retire; no unrelated setting can change.
 */
export function pythonReleaseConfigurationTransition(
  bindings,
  desired,
  descriptor,
  beforeBytes,
  afterBytes,
  markerBytes,
  environment,
) {
  assert.equal(descriptor.version, 1)
  assert.equal(descriptor.environment, environment)
  for (const key of [
    'beforeSha256',
    'afterSha256',
    'runtimeManifestSha256',
    'distributionSha256',
    'markerSha256',
    'previousRuntimeSha256',
  ])
    assert(sha.test(descriptor[key]))
  assert.equal(digest(beforeBytes), descriptor.beforeSha256, 'Previous catalog bytes differ')
  assert.equal(digest(afterBytes), descriptor.afterSha256, 'Prepared catalog bytes differ')
  assert.equal(digest(markerBytes), descriptor.markerSha256, 'SDK upload incomplete or different')
  const before = JSON.parse(Buffer.from(beforeBytes).toString('utf8'))
  const after = JSON.parse(Buffer.from(afterBytes).toString('utf8'))
  const marker = JSON.parse(Buffer.from(markerBytes).toString('utf8'))
  assert.deepEqual(marker, {
    version: 1,
    runtimeManifestSha256: descriptor.runtimeManifestSha256,
    distributionSha256: descriptor.distributionSha256,
  })
  assert.equal(before.version, 1)
  assert.equal(after.version, 1)
  assert.deepEqual(after.parentOrigins, before.parentOrigins)
  assert.equal(after.deployments.length, before.deployments.length + 1)
  let retired = 0
  for (const [index, original] of before.deployments.entries()) {
    const selected = original.deployment.release.manifestSha256 === descriptor.previousRuntimeSha256
    if (selected) {
      assert.equal(original.status, 'active')
      assert.equal(original.deployment.release.profileId, 'python-browser')
      retired += 1
    }
    assert.deepEqual(
      after.deployments[index],
      selected ? { ...original, status: 'retired' } : original,
    )
  }
  assert.equal(retired, 1, 'Expected exactly one previous authoring SDK')
  const added = after.deployments.at(-1)
  assert.equal(added.status, 'active')
  const release = added.deployment.release
  assert.equal(release.profileId, 'python-browser')
  assert.equal(release.releaseId, '2026-12-12-objectives-1')
  assert.equal(release.manifestSha256, descriptor.runtimeManifestSha256)
  assert.equal(release.manifest.programmingLanguage, 'python')
  for (const capability of ['edit', 'execute', 'export-source'])
    assert(release.manifest.capabilities.includes(capability))
  for (const feature of [
    'python-source-analysis-batch-v1',
    'python-scoped-evidence-v2',
    'python-public-namespace-v1',
    'python-bound-member-evidence-v1',
    'python-project-module-probes-v1',
  ])
    assert(release.manifest.python.features.includes(feature))
  assert.equal(
    after.deployments.filter(
      (entry) =>
        entry.status === 'active' && entry.deployment.release.profileId === 'python-browser',
    ).length,
    1,
  )
  const plain = bindings.filter((binding) => binding.type === 'plain_text')
  const actual = Object.fromEntries(plain.map(({ name, text }) => [name, text]))
  assert.equal(Object.keys(actual).length, plain.length)
  assert([descriptor.beforeSha256, descriptor.afterSha256].includes(actual[selector]))
  assert.deepEqual({ ...actual, [selector]: descriptor.afterSha256 }, desired)
  return actual[selector] === descriptor.afterSha256
    ? {}
    : { [selector]: { before: descriptor.beforeSha256, after: descriptor.afterSha256 } }
}
