import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { pythonReleaseConfigurationTransition } from './runtime-python-release-config.mjs'

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const objectives = { releaseId: '2026-12-12-objectives-1' }
const multiplayerRelease = { releaseId: '2026-12-22-multiplayer-1', multiplayer: true }
const pgzeroRelease = {
  releaseId: '2026-12-23-multiplayer-pgzero-1',
  multiplayer: true,
  multiplayerPgzero: true,
}
function fixture(release = objectives) {
  const old = {
    version: 1,
    parentOrigins: ['https://kids.test'],
    deployments: [
      {
        status: 'retired',
        deployment: { release: { profileId: 'python-browser', manifestSha256: '0'.repeat(64) } },
      },
      {
        status: 'active',
        deployment: { release: { profileId: 'python-browser', manifestSha256: 'a'.repeat(64) } },
      },
    ],
  }
  const current = structuredClone(old)
  current.deployments[1].status = 'retired'
  current.deployments.push({
    status: 'active',
    deployment: {
      release: {
        profileId: 'python-browser',
        releaseId: release.releaseId,
        manifestSha256: 'b'.repeat(64),
        manifest: {
          programmingLanguage: 'python',
          capabilities: ['edit', 'execute', 'export-source'],
          extensions: [
            { id: 'python-turtle', versions: ['1.0.0'] },
            ...(release.multiplayer ? [{ id: 'multiplayer', versions: ['1.0.0'] }] : []),
          ],
          python: {
            features: [
              'python-source-analysis-batch-v1',
              'python-scoped-evidence-v2',
              'python-public-namespace-v1',
              'python-bound-member-evidence-v1',
              'python-project-module-probes-v1',
              ...(release.multiplayer ? ['python-multiplayer-turtle-v1'] : []),
              ...(release.multiplayerPgzero ? ['python-multiplayer-pgzero-v1'] : []),
              ...(release.multiplayerPygame ? ['python-multiplayer-pygame-v1'] : []),
              ...(release.multiplayerRaylib2d ? ['python-multiplayer-raylib2d-v1'] : []),
              ...(release.multiplayerRaylib3d ? ['python-multiplayer-raylib3d-v1'] : []),
            ],
          },
        },
      },
    },
  })
  const marker = {
    version: 1,
    runtimeManifestSha256: 'b'.repeat(64),
    distributionSha256: 'c'.repeat(64),
  }
  return { old, current, marker }
}
function prove(f, environment = 'production', alreadyActive = false, release = objectives) {
  const beforeBytes = Buffer.from(JSON.stringify(f.old))
  const afterBytes = Buffer.from(JSON.stringify(f.current))
  const markerBytes = Buffer.from(JSON.stringify(f.marker))
  const descriptor = {
    version: 1,
    environment: 'production',
    beforeSha256: hash(beforeBytes),
    afterSha256: hash(afterBytes),
    runtimeManifestSha256: 'b'.repeat(64),
    distributionSha256: 'c'.repeat(64),
    markerSha256: hash(markerBytes),
    previousRuntimeSha256: 'a'.repeat(64),
  }
  const desired = {
    OTHER_SETTING: 'https://reviewed.test',
    STUDIO_PYTHON_DISTRIBUTIONS_SHA256: descriptor.afterSha256,
  }
  const bindings = Object.entries({
    ...desired,
    STUDIO_PYTHON_DISTRIBUTIONS_SHA256: alreadyActive
      ? descriptor.afterSha256
      : descriptor.beforeSha256,
  }).map(([name, text]) => ({ type: 'plain_text', name, text }))
  bindings.push({ type: 'secret_text', name: 'INTERNAL_TOKEN' })
  return pythonReleaseConfigurationTransition(
    bindings,
    desired,
    descriptor,
    beforeBytes,
    afterBytes,
    markerBytes,
    environment,
    release,
  )
}

test('promotes one SDK while retaining historical bytes and supports the already-active case', () => {
  const changes = prove(fixture())
  assert.deepEqual(Object.keys(changes), ['STUDIO_PYTHON_DISTRIBUTIONS_SHA256'])
  assert.notEqual(
    changes.STUDIO_PYTHON_DISTRIBUTIONS_SHA256.before,
    changes.STUDIO_PYTHON_DISTRIBUTIONS_SHA256.after,
  )
  assert.deepEqual(prove(fixture(), 'production', true), {})
})

test('refuses changing old source identity, parents, history, capabilities or incomplete SDKs', () => {
  for (const mutate of [
    (f) => (f.current.deployments[0].status = 'active'),
    (f) => (f.current.deployments[1].deployment.release.manifestSha256 = 'd'.repeat(64)),
    (f) => (f.current.deployments[1].status = 'active'),
    (f) => f.current.deployments.splice(0, 1),
    (f) => f.current.parentOrigins.push('https://unknown.test'),
    (f) => (f.current.deployments[2].deployment.release.profileId = 'other'),
    (f) => f.current.deployments[2].deployment.release.manifest.capabilities.pop(),
    (f) => f.current.deployments[2].deployment.release.manifest.python.features.pop(),
    (f) => (f.marker.distributionSha256 = 'd'.repeat(64)),
  ]) {
    const f = fixture()
    mutate(f)
    assert.throws(() => prove(f))
  }
  assert.throws(() => prove(fixture(), 'staging'))
})

test('the expected permanent identity comes from the reviewed environment entry', () => {
  assert.deepEqual(
    Object.keys(prove(fixture(multiplayerRelease), 'production', false, multiplayerRelease)),
    ['STUDIO_PYTHON_DISTRIBUTIONS_SHA256'],
  )
  assert.throws(() => prove(fixture(), 'production', false, multiplayerRelease))
  assert.throws(() => prove(fixture(multiplayerRelease)))
  assert.throws(() => prove(fixture(), 'production', false, null))
  assert.throws(() => prove(fixture(), 'production', false, { releaseId: '' }))
})

test('Multiplayer is declared exactly when the entry asks, over the Python bridge', () => {
  for (const mutate of [
    (f) => f.current.deployments[2].deployment.release.manifest.extensions.pop(),
    (f) => f.current.deployments[2].deployment.release.manifest.python.features.pop(),
    (f) =>
      f.current.deployments[2].deployment.release.manifest.extensions.push({
        id: 'multiplayer',
        versions: ['1.0.0'],
      }),
  ]) {
    const f = fixture(multiplayerRelease)
    mutate(f)
    assert.throws(() => prove(f, 'production', false, multiplayerRelease))
  }
  const quiet = fixture()
  quiet.current.deployments[2].deployment.release.manifest.extensions.push({
    id: 'multiplayer',
    versions: ['1.0.0'],
  })
  assert.throws(() => prove(quiet))
})

test('Pygame Zero opens in the match exactly when the reviewed entry asks, per engine', () => {
  assert.deepEqual(Object.keys(prove(fixture(pgzeroRelease), 'production', false, pgzeroRelease)), [
    'STUDIO_PYTHON_DISTRIBUTIONS_SHA256',
  ])
  // Bytes with the Pygame Zero execution under an entry that did not ask for it.
  assert.throws(() => prove(fixture(pgzeroRelease), 'production', false, multiplayerRelease))
  // An entry that asks for it over bytes without it.
  const missing = fixture(pgzeroRelease)
  missing.current.deployments[2].deployment.release.manifest.python.features.pop()
  assert.throws(() => prove(missing, 'production', false, pgzeroRelease))
  // Pygame Zero never opens without the Multiplayer itself.
  assert.throws(() =>
    prove(fixture(objectives), 'production', false, { ...objectives, multiplayerPgzero: true }),
  )
})

test('pygame-ce opens in the match exactly when the reviewed entry asks, per engine', () => {
  const pygameRelease = {
    releaseId: '2026-12-23-multiplayer-pygame-1',
    multiplayer: true,
    multiplayerPygame: true,
  }
  assert.deepEqual(Object.keys(prove(fixture(pygameRelease), 'production', false, pygameRelease)), [
    'STUDIO_PYTHON_DISTRIBUTIONS_SHA256',
  ])
  // Bytes with the pygame-ce execution under an entry that did not ask for it.
  assert.throws(() => prove(fixture(pygameRelease), 'production', false, multiplayerRelease))
  // An entry that asks for it over bytes without it.
  assert.throws(() => prove(fixture(multiplayerRelease), 'production', false, pygameRelease))
  // pygame-ce never opens without the Multiplayer itself, and one engine's mark is not another's.
  assert.throws(() =>
    prove(fixture(objectives), 'production', false, { ...objectives, multiplayerPygame: true }),
  )
  assert.throws(() => prove(fixture(pgzeroRelease), 'production', false, pygameRelease))
})

test('Raylib 2D and Raylib 3D open in the match exactly when the reviewed entry asks, per extension', () => {
  const raylibRelease = {
    releaseId: '2026-12-23-multiplayer-raylib-1',
    multiplayer: true,
    multiplayerRaylib2d: true,
    multiplayerRaylib3d: true,
  }
  assert.deepEqual(Object.keys(prove(fixture(raylibRelease), 'production', false, raylibRelease)), [
    'STUDIO_PYTHON_DISTRIBUTIONS_SHA256',
  ])
  // Bytes with the Raylib execution under an entry that did not ask for it.
  assert.throws(() => prove(fixture(raylibRelease), 'production', false, multiplayerRelease))
  // An entry that asks for it over bytes without it.
  assert.throws(() => prove(fixture(multiplayerRelease), 'production', false, raylibRelease))
  // One extension's mark is never the other's.
  const only2d = { ...raylibRelease, multiplayerRaylib3d: undefined }
  assert.throws(() => prove(fixture(only2d), 'production', false, raylibRelease))
  assert.throws(() => prove(fixture(raylibRelease), 'production', false, only2d))
  // Raylib never opens without the Multiplayer itself.
  assert.throws(() =>
    prove(fixture(objectives), 'production', false, { ...objectives, multiplayerRaylib2d: true }),
  )
})

test('a Escola acrescenta apenas sua origem exata, sem retirar a das famílias', () => {
  const schoolOrigin = 'https://escola-production-05542496.up.railway.app'
  const release = { ...objectives, schoolOrigin }
  const sample = fixture()
  sample.current.parentOrigins.push(schoolOrigin)
  assert.doesNotThrow(() => prove(sample, 'production', false, release))
  assert.throws(() => prove(sample))
  assert.throws(() =>
    prove(sample, 'production', false, { ...release, schoolOrigin: `${schoolOrigin}.invalid` }),
  )
  sample.current.parentOrigins.shift()
  assert.throws(() => prove(sample, 'production', false, release))
  sample.current.parentOrigins.unshift('https://kids.test')
  sample.current.parentOrigins.push('https://unknown.test')
  assert.throws(() => prove(sample, 'production', false, release))
})
