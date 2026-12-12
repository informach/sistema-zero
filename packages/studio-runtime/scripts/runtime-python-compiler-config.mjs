import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const selector = 'STUDIO_PYTHON_DISTRIBUTIONS_SHA256'
const sha = /^[a-f0-9]{64}$/
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

/** Source-approved public metadata only. The upload factory separately verifies
 * every SDK byte before publishing complete.json. This proof never grants a project
 * access to the compiler or changes its execution runtime.
 */
export function compilerConfigurationTransition(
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
    'compilerManifestSha256',
    'distributionSha256',
    'markerSha256',
    'publicRuntimeSha256',
  ])
    assert(sha.test(descriptor[key]))
  assert.equal(digest(beforeBytes), descriptor.beforeSha256, 'Previous catalog bytes differ')
  assert.equal(digest(afterBytes), descriptor.afterSha256, 'Prepared catalog bytes differ')
  assert.equal(
    digest(markerBytes),
    descriptor.markerSha256,
    'Compiler upload is incomplete or different',
  )
  const before = JSON.parse(Buffer.from(beforeBytes).toString('utf8'))
  const after = JSON.parse(Buffer.from(afterBytes).toString('utf8'))
  const marker = JSON.parse(Buffer.from(markerBytes).toString('utf8'))
  assert.equal(before.version, 1)
  assert.equal(after.version, 1)
  assert.equal(marker.version, 1)
  assert.equal(marker.runtimeManifestSha256, descriptor.compilerManifestSha256)
  assert.equal(marker.distributionSha256, descriptor.distributionSha256)
  assert.deepEqual(after.parentOrigins, before.parentOrigins)
  assert.equal(after.deployments.length, before.deployments.length + 1)
  assert.deepEqual(
    after.deployments.slice(0, -1),
    before.deployments,
    'Existing SDK releases changed',
  )
  assert(
    before.deployments.some(
      (entry) =>
        entry.status === 'active' &&
        entry.deployment.release.manifestSha256 === descriptor.publicRuntimeSha256,
    ),
  )
  const added = after.deployments.at(-1)
  assert.equal(added.status, 'active')
  const release = added.deployment.release
  assert.equal(release.profileId, 'python-objective-compiler')
  assert.equal(release.releaseId, '2026-12-12-1')
  assert.equal(release.manifestSha256, descriptor.compilerManifestSha256)
  assert.equal(release.manifest.programmingLanguage, 'python')
  assert.deepEqual(release.manifest.capabilities, ['execute'])
  for (const feature of [
    'python-source-analysis-batch-v1',
    'python-scoped-evidence-v2',
    'python-public-namespace-v1',
    'python-bound-member-evidence-v1',
  ])
    assert(release.manifest.python.features.includes(feature))
  const plain = bindings.filter((binding) => binding.type === 'plain_text')
  const actual = Object.fromEntries(plain.map(({ name, text }) => [name, text]))
  assert.equal(Object.keys(actual).length, plain.length, 'Duplicate public binding')
  assert(
    [descriptor.beforeSha256, descriptor.afterSha256].includes(actual[selector]),
    'Unreviewed active catalog',
  )
  assert.deepEqual(
    { ...actual, [selector]: descriptor.afterSha256 },
    desired,
    'Unreviewed setting drift',
  )
  return actual[selector] === descriptor.afterSha256
    ? {}
    : {
        [selector]: { before: descriptor.beforeSha256, after: descriptor.afterSha256 },
      }
}
