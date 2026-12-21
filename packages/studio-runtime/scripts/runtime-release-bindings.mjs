import assert from 'node:assert/strict'

const privateBindings = Object.freeze([
  {
    name: 'PythonSourceAnalysisJobs',
    class_name: 'PythonSourceAnalysisJob',
    tag: 'v5-private-python-source-analysis',
  },
  {
    name: 'PythonSdkCurationJobs',
    class_name: 'PythonSdkCurationJob',
    tag: 'v6-private-python-sdk-curation',
  },
])

/** Only the two reviewed private SQLite namespaces may be added. Existing
 * namespaces, secrets, buckets and rate limiters must retain their exact metadata.
 */
export function runtimeBindingPlan(before, config, migrations, plainTextChanges = {}) {
  assert(Array.isArray(before) && Array.isArray(config?.durable_objects?.bindings))
  const names = new Map(before.map((binding) => [binding.name, binding]))
  assert.equal(names.size, before.length, 'Duplicate existing runtime binding')
  // Check the resource destination before image push/deploy, rather than discovering
  // a conflicting live binding only in the post-publication preservation check.
  assert(Array.isArray(config.r2_buckets), 'Reviewed R2 configuration required')
  assert.equal(
    config.r2_buckets.length,
    before.filter((binding) => binding.type === 'r2_bucket').length,
    'Unreviewed runtime R2 addition or removal',
  )
  const buckets = new Set()
  for (const bucket of config.r2_buckets) {
    assert(!buckets.has(bucket.binding), 'Duplicate reviewed R2 binding')
    buckets.add(bucket.binding)
    const existing = names.get(bucket.binding)
    assert.equal(existing?.type, 'r2_bucket', 'Reviewed R2 binding missing from runtime')
    assert.equal(
      existing.bucket_name,
      bucket.bucket_name,
      `Runtime R2 destination drift: ${bucket.binding}`,
    )
    assert.equal(
      existing.jurisdiction ?? 'default',
      bucket.jurisdiction ?? 'default',
      `Runtime R2 jurisdiction drift: ${bucket.binding}`,
    )
  }
  const configured = config.durable_objects.bindings
  for (const binding of before.filter((binding) => binding.type === 'durable_object_namespace'))
    assert(
      configured.some(
        (item) => item.name === binding.name && item.class_name === binding.class_name,
      ),
      'Existing runtime namespace missing from source',
    )
  for (const item of privateBindings) {
    assert(
      configured.some(
        (binding) => binding.name === item.name && binding.class_name === item.class_name,
      ),
      'Private runtime binding missing from source',
    )
    assert(
      migrations.some(
        (migration) =>
          migration.tag === item.tag && migration.new_sqlite_classes?.includes(item.class_name),
      ),
      'Private SQLite migration missing',
    )
  }
  for (const binding of configured) {
    const existing = names.get(binding.name)
    if (existing) {
      assert.equal(existing.type, 'durable_object_namespace')
      assert.equal(existing.class_name, binding.class_name, 'Existing runtime class changed')
    } else {
      assert(
        privateBindings.some(
          (item) => item.name === binding.name && item.class_name === binding.class_name,
        ),
        'Unreviewed runtime binding addition',
      )
    }
  }
  const additions = privateBindings.filter((binding) => !names.has(binding.name))
  const expected = structuredClone(before)
  for (const [name, change] of Object.entries(plainTextChanges)) {
    assert.equal(name, 'STUDIO_PYTHON_DISTRIBUTIONS_SHA256', 'Unreviewed setting transition')
    assert(/^[a-f0-9]{64}$/.test(change.before) && /^[a-f0-9]{64}$/.test(change.after))
    const existing = names.get(name)
    assert.equal(existing?.type, 'plain_text')
    assert.equal(existing.text, change.before, 'Active selector changed')
    expected.find((binding) => binding.name === name).text = change.after
  }
  return { before: expected, additions }
}

export function verifyRuntimeBindings(plan, after) {
  assert(Array.isArray(after))
  const names = new Map(after.map((binding) => [binding.name, binding]))
  assert.equal(names.size, after.length, 'Duplicate published runtime binding')
  assert.equal(
    after.length,
    plan.before.length + plan.additions.length,
    'Unexpected runtime binding count',
  )
  for (const binding of plan.before)
    assert.deepEqual(names.get(binding.name), binding, `Existing binding changed: ${binding.name}`)
  const namespaces = new Set(
    plan.before
      .filter((binding) => binding.type === 'durable_object_namespace')
      .map((binding) => binding.namespace_id),
  )
  return plan.additions.map(({ name, class_name }) => {
    const binding = names.get(name)
    assert(
      binding && /^[a-f0-9]{32}$/.test(binding.namespace_id ?? ''),
      'Invalid private namespace',
    )
    assert(!namespaces.has(binding.namespace_id), 'Private namespace aliases another binding')
    namespaces.add(binding.namespace_id)
    assert.deepEqual(binding, {
      type: 'durable_object_namespace',
      name,
      class_name,
      namespace_id: binding.namespace_id,
    })
    return binding
  })
}
