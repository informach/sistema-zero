import assert from 'node:assert/strict'
import test from 'node:test'
import { runtimeBindingPlan, verifyRuntimeBindings } from './runtime-release-bindings.mjs'

function fixture() {
  const before = [
    { name: 'INTERNAL_TOKEN', type: 'secret_text' },
    { name: 'PRO_ARTIFACTS', type: 'r2_bucket', bucket_name: 'artifacts-staging' },
    {
      name: 'PythonInspectionJobs',
      type: 'durable_object_namespace',
      class_name: 'PythonInspectionJob',
      namespace_id: 'a'.repeat(32),
    },
  ]
  const bindings = [
    { name: 'PythonInspectionJobs', class_name: 'PythonInspectionJob' },
    { name: 'PythonSourceAnalysisJobs', class_name: 'PythonSourceAnalysisJob' },
    { name: 'PythonSdkCurationJobs', class_name: 'PythonSdkCurationJob' },
  ]
  const migrations = [
    { tag: 'v5-private-python-source-analysis', new_sqlite_classes: ['PythonSourceAnalysisJob'] },
    { tag: 'v6-private-python-sdk-curation', new_sqlite_classes: ['PythonSdkCurationJob'] },
  ]
  const after = [
    ...before,
    ...bindings.slice(1).map((binding, index) => ({
      ...binding,
      type: 'durable_object_namespace',
      namespace_id: (index ? 'c' : 'b').repeat(32),
    })),
  ]
  const config = {
    durable_objects: { bindings },
    r2_buckets: [{ binding: 'PRO_ARTIFACTS', bucket_name: 'artifacts-staging' }],
  }
  return { before, after, config, migrations }
}

test('the reviewed SQLite additions pass while the former all-identical invariant fails', () => {
  const f = fixture()
  assert.throws(() => assert.deepEqual(f.after, f.before))
  const plan = runtimeBindingPlan(f.before, f.config, f.migrations)
  assert.deepEqual(verifyRuntimeBindings(plan, f.after.toReversed()), f.after.slice(-2))
  assert.equal(plan.additions.length, 2)
})

test('an already applied private migration preserves the same namespaces on the next release', () => {
  const f = fixture()
  const plan = runtimeBindingPlan(f.after, f.config, f.migrations)
  assert.equal(plan.additions.length, 0)
  assert.deepEqual(verifyRuntimeBindings(plan, f.after), [])
})

test('bucket drift, missing bindings and unreviewed R2 additions fail before publication', () => {
  const f = fixture()
  for (const r2_buckets of [
    [{ binding: 'PRO_ARTIFACTS', bucket_name: 'artifacts-production' }],
    [{ ...f.config.r2_buckets[0], jurisdiction: 'eu' }],
    [],
    [...f.config.r2_buckets, { binding: 'EXTRA', bucket_name: 'artifacts-staging' }],
    [...f.config.r2_buckets, ...f.config.r2_buckets],
  ])
    assert.throws(() => runtimeBindingPlan(f.before, { ...f.config, r2_buckets }, f.migrations))
  assert.throws(() =>
    runtimeBindingPlan(
      [...f.before, { name: 'EXTRA', type: 'r2_bucket', bucket_name: 'artifacts-production' }],
      f.config,
      f.migrations,
    ),
  )
})

test('removed or altered existing secrets, buckets and namespaces remain forbidden', () => {
  for (const index of [0, 1, 2]) {
    const f = fixture()
    const plan = runtimeBindingPlan(f.before, f.config, f.migrations)
    for (const changed of [
      f.after.filter((_, i) => i !== index),
      f.after.map((binding, i) => (i === index ? { ...binding, type: 'plain_text' } : binding)),
    ])
      assert.throws(() => verifyRuntimeBindings(plan, changed))
  }
})

test('unreviewed additions, duplicate names, namespace reuse and missing migrations fail', () => {
  const f = fixture()
  assert.throws(() => runtimeBindingPlan(f.before, f.config, []))
  assert.throws(() =>
    runtimeBindingPlan(
      f.before,
      {
        ...f.config,
        durable_objects: {
          bindings: [...f.config.durable_objects.bindings, { name: 'Other', class_name: 'Other' }],
        },
      },
      f.migrations,
    ),
  )
  const plan = runtimeBindingPlan(f.before, f.config, f.migrations)
  assert.throws(() => verifyRuntimeBindings(plan, [...f.after, f.after[0]]))
  assert.throws(() =>
    verifyRuntimeBindings(
      plan,
      f.after.map((binding, index) =>
        index === 3 ? { ...binding, namespace_id: 'a'.repeat(32) } : binding,
      ),
    ),
  )
  assert.throws(() =>
    verifyRuntimeBindings(
      plan,
      f.after.map((binding, index) =>
        index === 3 ? { ...binding, class_name: 'Other' } : binding,
      ),
    ),
  )
})
