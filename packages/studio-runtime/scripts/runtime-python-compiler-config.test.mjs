import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { compilerConfigurationTransition } from './runtime-python-compiler-config.mjs'
import { runtimeBindingPlan, verifyRuntimeBindings } from './runtime-release-bindings.mjs'

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
function fixture() {
  const publicRelease = {
    status: 'active',
    deployment: { release: { manifestSha256: 'a'.repeat(64) } },
  }
  const old = { version: 1, parentOrigins: ['https://kids.test'], deployments: [publicRelease] }
  const entry = {
    status: 'active',
    deployment: {
      release: {
        profileId: 'python-objective-compiler',
        releaseId: '2026-12-12-1',
        manifestSha256: 'b'.repeat(64),
        manifest: {
          programmingLanguage: 'python',
          capabilities: ['execute'],
          python: {
            features: [
              'python-source-analysis-batch-v1',
              'python-scoped-evidence-v2',
              'python-public-namespace-v1',
              'python-bound-member-evidence-v1',
            ],
          },
        },
      },
    },
  }
  const current = { ...old, deployments: [...old.deployments, entry] }
  const marker = {
    version: 1,
    runtimeManifestSha256: 'b'.repeat(64),
    distributionSha256: 'c'.repeat(64),
  }
  const beforeBytes = Buffer.from(JSON.stringify(old)),
    afterBytes = Buffer.from(JSON.stringify(current)),
    markerBytes = Buffer.from(JSON.stringify(marker))
  const descriptor = {
    version: 1,
    environment: 'production',
    beforeSha256: hash(beforeBytes),
    afterSha256: hash(afterBytes),
    compilerManifestSha256: marker.runtimeManifestSha256,
    distributionSha256: marker.distributionSha256,
    markerSha256: hash(markerBytes),
    publicRuntimeSha256: publicRelease.deployment.release.manifestSha256,
  }
  const vars = {
    OTHER_PUBLIC_SETTING: 'https://configured.test',
    STUDIO_PYTHON_DISTRIBUTIONS_SHA256: descriptor.afterSha256,
  }
  const bindings = Object.entries({
    ...vars,
    STUDIO_PYTHON_DISTRIBUTIONS_SHA256: descriptor.beforeSha256,
  }).map(([name, text]) => ({ type: 'plain_text', name, text }))
  return { old, current, marker, descriptor, vars, bindings, beforeBytes, afterBytes, markerBytes }
}

test('only an additive pinned compiler catalog can replace its reviewed selector', () => {
  const f = fixture()
  const changes = compilerConfigurationTransition(
    f.bindings,
    f.vars,
    f.descriptor,
    f.beforeBytes,
    f.afterBytes,
    f.markerBytes,
    'production',
  )
  assert.deepEqual(changes, {
    STUDIO_PYTHON_DISTRIBUTIONS_SHA256: {
      before: f.descriptor.beforeSha256,
      after: f.descriptor.afterSha256,
    },
  })
  f.bindings.find((b) => b.name === 'STUDIO_PYTHON_DISTRIBUTIONS_SHA256').text =
    f.descriptor.afterSha256
  assert.deepEqual(
    compilerConfigurationTransition(
      f.bindings,
      f.vars,
      f.descriptor,
      f.beforeBytes,
      f.afterBytes,
      f.markerBytes,
      'production',
    ),
    {},
  )
})

test('configuration proof refuses changed parents, learner release, key, purpose, bytes or completion marker', () => {
  for (const mutate of [
    (f) => f.current.parentOrigins.push('https://unreviewed.test'),
    (f) => (f.current.deployments[0].status = 'retired'),
    (f) => (f.current.deployments[1].deployment.release.profileId = 'python-browser'),
    (f) => f.current.deployments[1].deployment.release.manifest.capabilities.push('edit'),
    (f) => f.current.deployments[1].deployment.release.manifest.python.features.pop(),
    (f) => (f.bindings[0].text = 'unreviewed'),
    (f) => (f.marker.runtimeManifestSha256 = 'd'.repeat(64)),
  ]) {
    const f = fixture()
    mutate(f)
    f.afterBytes = Buffer.from(JSON.stringify(f.current))
    f.markerBytes = Buffer.from(JSON.stringify(f.marker))
    // Even a self-consistent digest cannot authorize a changed learner runtime or origin.
    f.descriptor.afterSha256 = hash(f.afterBytes)
    f.vars.STUDIO_PYTHON_DISTRIBUTIONS_SHA256 = f.descriptor.afterSha256
    f.descriptor.markerSha256 = hash(f.markerBytes)
    assert.throws(() =>
      compilerConfigurationTransition(
        f.bindings,
        f.vars,
        f.descriptor,
        f.beforeBytes,
        f.afterBytes,
        f.markerBytes,
        'production',
      ),
    )
  }
  const f = fixture()
  assert.throws(() =>
    compilerConfigurationTransition(
      f.bindings,
      f.vars,
      f.descriptor,
      f.beforeBytes,
      f.afterBytes,
      f.markerBytes,
      'staging',
    ),
  )
  assert.throws(() =>
    compilerConfigurationTransition(
      f.bindings,
      f.vars,
      f.descriptor,
      f.beforeBytes,
      Buffer.from('{}'),
      f.markerBytes,
      'production',
    ),
  )
  assert.throws(() =>
    compilerConfigurationTransition(
      f.bindings,
      f.vars,
      f.descriptor,
      f.beforeBytes,
      f.afterBytes,
      Buffer.from('{}'),
      'production',
    ),
  )
})

test('binding proof allows only the exact approved selector replacement, preserving secrets', () => {
  const before = [
    { name: 'INTERNAL_TOKEN', type: 'secret_text' },
    { name: 'STUDIO_PYTHON_DISTRIBUTIONS_SHA256', type: 'plain_text', text: 'a'.repeat(64) },
  ]
  const config = {
    durable_objects: {
      bindings: [
        { name: 'PythonSourceAnalysisJobs', class_name: 'PythonSourceAnalysisJob' },
        { name: 'PythonSdkCurationJobs', class_name: 'PythonSdkCurationJob' },
      ],
    },
  }
  const migrations = [
    { tag: 'v5-private-python-source-analysis', new_sqlite_classes: ['PythonSourceAnalysisJob'] },
    { tag: 'v6-private-python-sdk-curation', new_sqlite_classes: ['PythonSdkCurationJob'] },
  ]
  const changes = {
    STUDIO_PYTHON_DISTRIBUTIONS_SHA256: { before: 'a'.repeat(64), after: 'b'.repeat(64) },
  }
  const plan = runtimeBindingPlan(before, config, migrations, changes)
  const after = [
    before[0],
    { ...before[1], text: 'b'.repeat(64) },
    ...config.durable_objects.bindings.map((b, i) => ({
      ...b,
      type: 'durable_object_namespace',
      namespace_id: (i ? 'd' : 'c').repeat(32),
    })),
  ]
  verifyRuntimeBindings(plan, after)
  assert.equal(before[1].text, 'a'.repeat(64))
  assert.throws(() =>
    runtimeBindingPlan(before, config, migrations, {
      INTERNAL_TOKEN: { before: 'a'.repeat(64), after: 'b'.repeat(64) },
    }),
  )
  assert.throws(() =>
    runtimeBindingPlan(before, config, migrations, {
      STUDIO_PYTHON_DISTRIBUTIONS_SHA256: { before: 'e'.repeat(64), after: 'b'.repeat(64) },
    }),
  )
  assert.throws(() =>
    verifyRuntimeBindings(
      plan,
      after.map((b) =>
        b.name === 'INTERNAL_TOKEN' ? { ...b, type: 'plain_text', text: 'unreviewed' } : b,
      ),
    ),
  )
})
