import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assertQualificationLive,
  qualificationAccount,
  qualificationConfiguration,
  qualificationIdentity,
  verifyQualificationBindings,
  verifyQualificationReceipt,
  warmReleaseApplications,
} from './runtime-qualification.mjs'

const sha = 'a'.repeat(40)
function source() {
  const classes = [
    'CheckSandboxPool',
    'ProBuildSandbox',
    'ThreeDCheckSandbox',
    'PythonInspectionJob',
    'PythonSourceAnalysisJob',
    'PythonSdkCurationJob',
  ]
  return {
    main: 'src/worker.ts',
    compatibility_date: '2026-07-01',
    compatibility_flags: ['nodejs_compat'],
    routes: ['https://production.invalid/*'],
    triggers: { crons: ['* * * * *'] },
    migrations: classes.map((name, index) => ({ tag: `v${index}`, new_sqlite_classes: [name] })),
    env: {
      staging: {
        name: 'canonical-stage',
        vars: {
          STUDIO_PYTHON_DISTRIBUTIONS_SHA256: 'b'.repeat(64),
          STUDIO_PYTHON_PREVIEW_ORIGIN: 'https://canonical-stage.invalid',
        },
        r2_buckets: ['PRO_ARTIFACTS', 'PYTHON_INPUTS', 'PYTHON_PREVIEWS'].map((binding) => ({
          binding,
          bucket_name: 'sistemazero-studio-artifacts-staging',
        })),
        durable_objects: {
          bindings: classes.map((class_name) => ({ name: class_name, class_name })),
        },
        containers: ['ProBuildSandbox', 'ThreeDCheckSandbox'].map((class_name) => ({
          class_name,
          image: './Dockerfile',
          max_instances: 50,
          instance_type: 'standard-2',
        })),
        ratelimits: [
          { name: 'BUILD_RATE_LIMITER', namespace_id: '1000', simple: { limit: 10, period: 60 } },
        ],
      },
    },
  }
}
function metadata(config) {
  return [
    ...Object.entries(config.vars).map(([name, text]) => ({ name, type: 'plain_text', text })),
    ...config.r2_buckets.map((item) => ({
      name: item.binding,
      type: 'r2_bucket',
      bucket_name: item.bucket_name,
    })),
    ...config.durable_objects.bindings.map((item, index) => ({
      name: item.name,
      type: 'durable_object_namespace',
      class_name: item.class_name,
      namespace_id: (index + 1).toString(16).padStart(32, '0'),
    })),
    ...config.ratelimits.map((item) => ({ ...item, type: 'ratelimit' })),
    { name: 'INTERNAL_TOKEN', type: 'secret_text' },
  ]
}
test('qualification is a fresh bounded staging-only Worker without inherited routes or cron', () => {
  const original = source(),
    before = structuredClone(original)
  const result = qualificationConfiguration(original, '12345', '1', sha)
  assert.deepEqual(original, before)
  assert.equal(result.account_id, qualificationAccount)
  assert.equal(result.name, 'sz-runtime-qualification-12345-1')
  assert.equal(result.env, undefined)
  assert.equal(result.routes, undefined)
  assert.deepEqual(result.triggers, { crons: [] })
  assert.deepEqual(
    result.containers.map((item) => item.max_instances),
    [4, 1],
  )
  assert.equal(verifyQualificationBindings(metadata(result), result).length, 6)
})

test('both applications are warmed with no learner data, redirects or ambiguous POST retries', async () => {
  const requests = []
  const origin = 'https://sz-runtime-qualification-12345-1.helena-bcc.workers.dev'
  const id = 'qa-release-12345-1-aaaaaaaaaaaa'
  const request = async (url, options) => {
    requests.push({ url, options })
    return Response.json({ ok: true, ms: 200 })
  }
  assert.deepEqual(await warmReleaseApplications(origin, 'synthetic', id, request), [
    { threeD: false, skipped: false },
    { threeD: true, skipped: false },
  ])
  assert.equal(requests.length, 2)
  for (const [index, { url, options }] of requests.entries()) {
    assert.equal(url, `${origin}/v1/check/warm`)
    assert.equal(options.method, 'POST')
    assert.equal(options.redirect, 'manual')
    assert(options.signal instanceof AbortSignal)
    assert.deepEqual(JSON.parse(options.body), { executionId: id, threeD: index === 1 })
  }
  for (const response of [
    new Response(null, { status: 401 }),
    new Response(null, { status: 307, headers: { Location: 'https://foreign.invalid' } }),
    Response.json({ ok: true, disabled: true }),
    Response.json({ ok: false }),
    new Response('invalid'),
  ]) {
    let calls = 0
    await assert.rejects(
      warmReleaseApplications(origin, 'synthetic', id, async () => {
        calls++
        return response
      }),
    )
    assert.equal(calls, 1)
  }
  await assert.rejects(warmReleaseApplications('https://foreign.invalid', 'synthetic', id, request))
  assert.equal(requests.length, 2)
})
test('production buckets, external namespaces, secret variables and destructive migrations are refused', () => {
  for (const mutate of [
    (x) => {
      x.env.staging.r2_buckets[0].bucket_name = 'sistemazero-studio-artifacts'
    },
    (x) => {
      x.env.staging.durable_objects.bindings[0].script_name = 'production'
    },
    (x) => {
      x.env.staging.vars.INTERNAL_TOKEN = 'never-store-a-secret-in-source'
    },
    (x) => {
      x.migrations[0].deleted_classes = ['Existing']
    },
  ]) {
    const value = source()
    mutate(value)
    assert.throws(() => qualificationConfiguration(value, '12345', '1', sha))
  }
  const config = qualificationConfiguration(source(), '12345', '1', sha)
  for (const mutate of [
    (x) => {
      x.push({ name: 'EXTRA', type: 'secret_text' })
    },
    (x) => {
      const dos = x.filter((v) => v.type === 'durable_object_namespace')
      dos[0].namespace_id = dos[1].namespace_id
    },
    (x) => {
      x.find((v) => v.type === 'durable_object_namespace').script_name = 'production'
    },
    (x) => {
      x.find((v) => v.type === 'r2_bucket').bucket_name = 'sistemazero-studio-artifacts'
    },
  ]) {
    const value = metadata(config)
    mutate(value)
    assert.throws(() => verifyQualificationBindings(value, config))
  }
})
test('only a recent hosted proof of the same source, image, Worker and outcomes permits promotion', async () => {
  const identity = qualificationIdentity('12345', '1', sha),
    now = Date.now()
  const expected = {
    source: sha,
    imageId: `sha256:${'b'.repeat(64)}`,
    profile: { runtimeFingerprint: 'c'.repeat(64) },
  }
  const receipt = {
    target: 'qualification',
    stage: 'HOSTED_VERIFIED',
    ...expected,
    githubRun: '12345',
    githubAttempt: '1',
    owner: identity.owner,
    workerName: identity.name,
    workerURL: identity.url,
    workerVersion: '00000000-0000-4000-8000-000000000001',
    imageRef: `registry.cloudflare.com/${qualificationAccount}/sistemazero-runtime-qualified@sha256:${'d'.repeat(64)}`,
    verifiedAt: new Date(now).toISOString(),
    hosted: {
      runtimeOrigin: identity.url,
      source: sha,
      stopped: true,
      cleanupFailures: 0,
      learnerDataRead: false,
      learnerDatabaseWrites: false,
      outcomes: [
        { correct: true, passed: true },
        { correct: false, passed: false },
      ],
    },
  }
  assert.deepEqual(verifyQualificationReceipt(receipt, expected, now), identity)
  let checked = 0
  const authority = {
    imageRef: receipt.imageRef,
    async version(name) {
      assert.equal(name, identity.name)
      return receipt.workerVersion
    },
    async applications(name, image) {
      assert.equal(name, identity.name)
      assert.equal(image, receipt.imageRef)
      checked += 1
    },
  }
  await assertQualificationLive(receipt, expected, authority)
  assert.equal(checked, 1)
  await assert.rejects(
    assertQualificationLive(receipt, expected, {
      ...authority,
      async version() {
        return '00000000-0000-4000-8000-000000000002'
      },
    }),
    /Worker changed/,
  )
  await assert.rejects(
    assertQualificationLive(receipt, expected, {
      ...authority,
      imageRef: `${receipt.imageRef.slice(0, -1)}e`,
    }),
    /image differs/,
  )
  await assert.rejects(
    assertQualificationLive(receipt, expected, {
      ...authority,
      async applications() {
        throw Error('Container image changed')
      },
    }),
    /Container image changed/,
  )
  for (const mutate of [
    (x) => {
      x.imageId = `sha256:${'e'.repeat(64)}`
    },
    (x) => {
      x.source = 'e'.repeat(40)
    },
    (x) => {
      x.workerName = 'sistemazero-studio-runtime-staging'
    },
    (x) => {
      x.hosted.stopped = false
    },
    (x) => {
      x.hosted.outcomes[1].passed = true
    },
    (x) => {
      x.stage = 'WORKER_PUBLISHED'
    },
    (x) => {
      x.verifiedAt = new Date(now - 4 * 60 * 60 * 1000 - 1).toISOString()
    },
  ]) {
    const value = structuredClone(receipt)
    mutate(value)
    assert.throws(() => verifyQualificationReceipt(value, expected, now))
  }
})
