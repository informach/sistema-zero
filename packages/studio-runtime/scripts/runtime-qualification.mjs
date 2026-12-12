import assert from 'node:assert/strict'

export const qualificationAccount = 'bcc0f2d44140e05b69152cba326132f8'
const classes = [
  'CheckSandboxPool',
  'ProBuildSandbox',
  'ThreeDCheckSandbox',
  'PythonInspectionJob',
  'PythonSourceAnalysisJob',
  'PythonSdkCurationJob',
]
export function qualificationIdentity(run, attempt, source) {
  assert(/^[0-9]{1,16}$/.test(run) && /^[0-9]{1,4}$/.test(attempt))
  assert(/^[a-f0-9]{40}$/.test(source))
  const name = `sz-runtime-qualification-${run}-${attempt}`
  return {
    name,
    owner: `informach/sistema-zero/${run}/${attempt}/${source}`,
    url: `https://${name}.helena-bcc.workers.dev`,
  }
}

/** Fresh namespaces and staging buckets only. Never inherit routes, domains,
 * queues, cron, production bindings or an external Durable Object namespace.
 */
export function qualificationConfiguration(source, run, attempt, sha) {
  const identity = qualificationIdentity(run, attempt, sha)
  const stage = structuredClone(source.env.staging)
  assert.equal(stage.r2_buckets.length, 3)
  for (const bucket of stage.r2_buckets)
    assert.equal(bucket.bucket_name, 'sistemazero-studio-artifacts-staging')
  assert.deepEqual(
    stage.durable_objects.bindings.map((x) => x.class_name).sort(),
    [...classes].sort(),
  )
  for (const binding of stage.durable_objects.bindings)
    assert.deepEqual(Object.keys(binding).sort(), ['class_name', 'name'])
  assert.equal(stage.containers.length, 2)
  assert.deepEqual(stage.containers.map((x) => x.class_name).sort(), [
    'ProBuildSandbox',
    'ThreeDCheckSandbox',
  ])
  for (const migration of source.migrations)
    assert.deepEqual(Object.keys(migration).sort(), ['new_sqlite_classes', 'tag'])
  assert.deepEqual(
    source.migrations.flatMap((x) => x.new_sqlite_classes).sort(),
    [...classes].sort(),
  )
  for (const name of Object.keys(stage.vars)) assert(!/TOKEN|SECRET|PASSWORD/.test(name))
  return {
    account_id: qualificationAccount,
    name: identity.name,
    main: source.main,
    compatibility_date: source.compatibility_date,
    compatibility_flags: structuredClone(source.compatibility_flags),
    workers_dev: true,
    keep_vars: true,
    triggers: { crons: [] },
    r2_buckets: stage.r2_buckets,
    durable_objects: stage.durable_objects,
    migrations: structuredClone(source.migrations),
    // Three scoped SDK leases may remain open while the execution lease runs.
    containers: stage.containers.map((item) => ({
      ...item,
      max_instances: item.class_name === 'ProBuildSandbox' ? 4 : 1,
    })),
    ratelimits: stage.ratelimits,
    vars: {
      ...stage.vars,
      STUDIO_PYTHON_PREVIEW_ORIGIN: identity.url,
      SZ_QUALIFICATION_OWNER: identity.owner,
    },
  }
}

export function qualificationApplications(name) {
  assert(/^sz-runtime-qualification-[0-9]{1,16}-[0-9]{1,4}$/.test(name))
  return [`${name}-probuildsandbox`, `${name}-threedchecksandbox`]
}

export function verifyQualificationBindings(actual, config) {
  const bindings = new Map(actual.map((item) => [item.name, item]))
  assert.equal(bindings.size, actual.length)
  const expectedNames = [
    ...Object.keys(config.vars),
    ...config.r2_buckets.map((x) => x.binding),
    ...config.durable_objects.bindings.map((x) => x.name),
    ...config.ratelimits.map((x) => x.name),
    'INTERNAL_TOKEN',
  ]
  assert.deepEqual([...bindings.keys()].sort(), expectedNames.sort())
  for (const [name, text] of Object.entries(config.vars))
    assert.deepEqual(bindings.get(name), { type: 'plain_text', name, text })
  assert.equal(bindings.get('INTERNAL_TOKEN')?.type, 'secret_text')
  for (const bucket of config.r2_buckets) {
    const actual = bindings.get(bucket.binding)
    assert.equal(actual?.type, 'r2_bucket')
    assert.equal(actual.bucket_name, bucket.bucket_name)
  }
  const namespaces = config.durable_objects.bindings.map((item) => {
    const actual = bindings.get(item.name)
    assert.equal(actual?.type, 'durable_object_namespace')
    assert.equal(actual.class_name, item.class_name)
    assert(actual.script_name === undefined || actual.script_name === config.name)
    assert(/^[a-f0-9]{32}$/.test(actual.namespace_id))
    return actual.namespace_id
  })
  assert.equal(new Set(namespaces).size, classes.length)
  for (const item of config.ratelimits) {
    const actual = bindings.get(item.name)
    assert.equal(actual?.type, 'ratelimit')
    assert.equal(String(actual.namespace_id), String(item.namespace_id))
  }
  return namespaces
}

export function verifyQualificationReceipt(receipt, expected, now = Date.now()) {
  assert.equal(receipt.target, 'qualification')
  assert.equal(receipt.stage, 'HOSTED_VERIFIED')
  assert.equal(receipt.source, expected.source)
  assert.equal(receipt.imageId, expected.imageId)
  assert.deepEqual(receipt.profile, expected.profile)
  const identity = qualificationIdentity(receipt.githubRun, receipt.githubAttempt, receipt.source)
  assert.equal(receipt.workerName, identity.name)
  assert.equal(receipt.workerURL, identity.url)
  assert.equal(receipt.owner, identity.owner)
  assert(/^[a-f0-9-]{36}$/.test(receipt.workerVersion))
  assert(
    new RegExp(
      `^registry\\.cloudflare\\.com/${qualificationAccount}/sistemazero-runtime-qualified@sha256:[a-f0-9]{64}$`,
    ).test(receipt.imageRef),
  )
  const verifiedAt = Date.parse(receipt.verifiedAt)
  assert(Number.isFinite(verifiedAt) && verifiedAt <= now && now - verifiedAt <= 4 * 60 * 60 * 1000)
  assert.equal(receipt.hosted?.runtimeOrigin, identity.url)
  assert.equal(receipt.hosted?.source, expected.source)
  assert.equal(receipt.hosted?.stopped, true)
  assert.equal(receipt.hosted?.cleanupFailures, 0)
  assert.equal(receipt.hosted?.learnerDataRead, false)
  assert.equal(receipt.hosted?.learnerDatabaseWrites, false)
  assert.deepEqual(
    receipt.hosted?.outcomes?.map(({ correct, passed }) => ({ correct, passed })),
    [
      { correct: true, passed: true },
      { correct: false, passed: false },
    ],
  )
  return identity
}

/** Recheck the live authority immediately before each production mutation. */
export async function assertQualificationLive(receipt, expected, authority) {
  verifyQualificationReceipt(receipt, expected)
  assert.equal(
    await authority.version(receipt.workerName),
    receipt.workerVersion,
    'Qualification Worker changed',
  )
  if (authority.imageRef !== undefined)
    assert.equal(authority.imageRef, receipt.imageRef, 'Qualification image differs')
  await authority.applications(receipt.workerName, receipt.imageRef)
}

/** Start both scale-to-zero applications before requiring live instance health.
 * Only the existing bounded warm endpoint is used; never retry a POST or follow
 * a redirect with the credential. No project or learner data is submitted.
 */
export async function warmReleaseApplications(origin, token, executionId, request = fetch) {
  assert(
    /^https:\/\/(sistemazero-studio-runtime(-staging)?|sz-runtime-qualification-[0-9]{1,16}-[0-9]{1,4})\.helena-bcc\.workers\.dev$/.test(
      origin,
    ),
  )
  assert(typeof token === 'string' && token.length > 0 && token.length <= 4096)
  assert(/^[a-z0-9][a-z0-9-]{15,95}$/.test(executionId))
  const results = []
  for (const threeD of [false, true]) {
    const response = await request(`${origin}/v1/check/warm`, {
      method: 'POST',
      redirect: 'manual',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ executionId, threeD }),
      signal: AbortSignal.timeout(90000),
    })
    assert(response.ok, 'Release warming failed; inspect state before repeating')
    const text = await response.text()
    assert(text.length <= 2048, 'Invalid warming response')
    let result
    try {
      result = JSON.parse(text)
    } catch {
      throw Error('Invalid warming response')
    }
    assert(result.ok === true && result.disabled !== true, 'Warming was not available')
    results.push({ threeD, skipped: result.skipped === true })
  }
  return results
}
