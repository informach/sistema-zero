import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const selector = 'STUDIO_PYTHON_DISTRIBUTIONS_SHA256'
const sha = /^[a-f0-9]{64}$/
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

/** Promote one public SDK, retaining every old deployment's immutable bytes.
 * Retired releases continue serving saved projects. Only the reviewed active
 * release of this same profile may retire; no unrelated setting can change.
 * `release` Ã© a entrada revisada do ambiente em
 * `scripts/release/objectives-python-releases.json`: a identidade permanente
 * esperada e se a release declara o Multiplayer (sÃ³ entÃ£o a extensÃ£o aparece).
 */
export function pythonReleaseConfigurationTransition(
  bindings,
  desired,
  descriptor,
  beforeBytes,
  afterBytes,
  markerBytes,
  environment,
  release,
) {
  assert(typeof release?.releaseId === 'string' && release.releaseId.length > 0)
  assert([undefined, true].includes(release.multiplayer))
  assert([undefined, true].includes(release.multiplayerPgzero))
  assert(!release.multiplayerPgzero || release.multiplayer)
  assert([undefined, true].includes(release.multiplayerPygame))
  assert(!release.multiplayerPygame || release.multiplayer)
  assert([undefined, true].includes(release.multiplayerRaylib2d))
  assert(!release.multiplayerRaylib2d || release.multiplayer)
  assert([undefined, true].includes(release.multiplayerRaylib3d))
  assert(!release.multiplayerRaylib3d || release.multiplayer)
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
  // SÃ³ a origem HTTPS exata da Escola de produÃ§Ã£o pode ser acrescentada, mantendo
  // todas as origens anteriores na mesma ordem e sem aceitar domÃ­nios por sufixo.
  if (release.schoolOrigin !== undefined) {
    assert(['staging', 'production'].includes(environment))
    assert.equal(
      release.schoolOrigin,
      environment === 'staging'
        ? 'https://escola-staging.up.railway.app'
        : 'https://escola-production-05542496.up.railway.app',
    )
    assert.deepEqual(after.parentOrigins, [
      ...new Set([...before.parentOrigins, release.schoolOrigin]),
    ])
  } else assert.deepEqual(after.parentOrigins, before.parentOrigins)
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
  const manifest = added.deployment.release
  assert.equal(manifest.profileId, 'python-browser')
  assert.equal(manifest.releaseId, release.releaseId)
  assert.equal(manifest.manifestSha256, descriptor.runtimeManifestSha256)
  assert.equal(manifest.manifest.programmingLanguage, 'python')
  for (const capability of ['edit', 'execute', 'export-source'])
    assert(manifest.manifest.capabilities.includes(capability))
  for (const feature of [
    'python-source-analysis-batch-v1',
    'python-scoped-evidence-v2',
    'python-public-namespace-v1',
    'python-bound-member-evidence-v1',
    'python-project-module-probes-v1',
  ])
    assert(manifest.manifest.python.features.includes(feature))
  // O Multiplayer sÃ³ aparece quando a entrada revisada o pede, e sobre a ponte Python dele.
  const multiplayer = (manifest.manifest.extensions ?? []).filter(({ id }) => id === 'multiplayer')
  assert.equal(
    multiplayer.length,
    release.multiplayer ? 1 : 0,
    'Unexpected Multiplayer declaration',
  )
  if (release.multiplayer)
    assert(manifest.manifest.python.features.includes('python-multiplayer-turtle-v1'))
  // Por motor: o Pygame Zero abre na partida sÃ³ quando a entrada revisada pede e os bytes trazem
  // a execuÃ§Ã£o protegida dele (sem o Multiplayer declarado, o recurso nÃ£o abre nada).
  if (release.multiplayer)
    assert.equal(
      manifest.manifest.python.features.includes('python-multiplayer-pgzero-v1'),
      release.multiplayerPgzero === true,
      'Pygame Zero Multiplayer differs from the reviewed release entry',
    )
  // pygame-ce (MP-41): the same per-engine proof, with the mark proposed to the Core
  // (`python-multiplayer-pygame-v1`). Until it exists, no bytes carry it and no entry may ask.
  if (release.multiplayer)
    assert.equal(
      manifest.manifest.python.features.includes('python-multiplayer-pygame-v1'),
      release.multiplayerPygame === true,
      'pygame-ce Multiplayer differs from the reviewed release entry',
    )
  // Raylib 2D and Raylib 3D (MP-42/MP-43): the same per-engine proof, one mark per extension.
  if (release.multiplayer) {
    assert.equal(
      manifest.manifest.python.features.includes('python-multiplayer-raylib2d-v1'),
      release.multiplayerRaylib2d === true,
      'Raylib 2D Multiplayer differs from the reviewed release entry',
    )
    assert.equal(
      manifest.manifest.python.features.includes('python-multiplayer-raylib3d-v1'),
      release.multiplayerRaylib3d === true,
      'Raylib 3D Multiplayer differs from the reviewed release entry',
    )
  }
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
