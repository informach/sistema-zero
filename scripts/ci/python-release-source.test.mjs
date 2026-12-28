import assert from 'node:assert/strict'
import { test } from 'node:test'
import { locatePinnedSdkBytes, resolvePythonReleaseSource } from './python-release-source.mjs'

function fixture() {
  const descriptor = {
    version: 1,
    environment: 'staging',
    qualificationRun: '123',
    qualifiedSource: 'a'.repeat(40),
  }
  const proof = {
    status: 'completed',
    conclusion: 'success',
    head_sha: descriptor.qualifiedSource,
    path: '.github/workflows/studio-runtime-image.yml',
    run_attempt: 2,
  }
  const jobs = {
    total_count: 2,
    jobs: [
      { name: 'image', status: 'completed', conclusion: 'success' },
      { name: 'original-sdk', status: 'completed', conclusion: 'skipped' },
    ],
  }
  const get = async (path) => {
    assert(['/actions/runs/123', '/actions/runs/123/attempts/2/jobs?per_page=100'].includes(path))
    return path.endsWith('/123') ? proof : jobs
  }
  return { descriptor, proof, jobs, get }
}
test('uses the pinned SDK source and actual qualified image attempt', async () => {
  const f = fixture()
  assert.deepEqual(
    await resolvePythonReleaseSource(
      f.descriptor,
      'staging',
      f.get,
      async (sha) => sha === f.descriptor.qualifiedSource,
    ),
    { run: '123', sha: f.descriptor.qualifiedSource },
  )
})
test('refuses absent ancestry, another environment, failed or SDK-only qualifications', async () => {
  const f = fixture()
  await assert.rejects(
    resolvePythonReleaseSource(f.descriptor, 'staging', f.get, async () => false),
  )
  await assert.rejects(
    resolvePythonReleaseSource(f.descriptor, 'production', f.get, async () => true),
  )
  f.jobs.jobs[0].conclusion = 'skipped'
  await assert.rejects(resolvePythonReleaseSource(f.descriptor, 'staging', f.get, async () => true))
  f.jobs.jobs[0].conclusion = 'success'
  f.proof.conclusion = 'failure'
  await assert.rejects(resolvePythonReleaseSource(f.descriptor, 'staging', f.get, async () => true))
})
test('refuses a different source, wrong workflow and incomplete job metadata', async () => {
  for (const mutate of [
    (f) => {
      f.proof.head_sha = 'b'.repeat(40)
    },
    (f) => {
      f.proof.path = '.github/workflows/objectives-runtime-profile.yml'
    },
    (f) => {
      f.jobs.total_count = 3
    },
  ]) {
    const f = fixture()
    mutate(f)
    await assert.rejects(
      resolvePythonReleaseSource(f.descriptor, 'staging', f.get, async () => true),
    )
  }
})

function artifacts(...entries) {
  const listing = { total_count: entries.length, artifacts: entries }
  const calls = []
  const get = async (path) => {
    calls.push(path)
    return listing
  }
  return { listing, calls, get }
}
const pinned = { run: '123', sha: 'a'.repeat(40) }
const name = `studio-runtime-image-${'a'.repeat(40)}`

test('reads the pinned SDK from its own unexpired artifact while it exists', async () => {
  const f = artifacts({ name, expired: false })
  assert.equal(await locatePinnedSdkBytes(pinned, f.get), 'artifact')
  assert.deepEqual(f.calls, [`/actions/runs/123/artifacts?name=${name}&per_page=100`])
})
test('an expired, absent or differently named artifact sends the deploy to the published bytes', async () => {
  assert.equal(await locatePinnedSdkBytes(pinned, artifacts({ name, expired: true }).get), 'bucket')
  assert.equal(await locatePinnedSdkBytes(pinned, artifacts().get), 'bucket')
  assert.equal(
    await locatePinnedSdkBytes(
      pinned,
      artifacts({ name: `studio-runtime-image-${'b'.repeat(40)}`, expired: false }).get,
    ),
    'bucket',
  )
})
test('refuses ambiguous or truncated artifact listings and malformed sources', async () => {
  await assert.rejects(
    locatePinnedSdkBytes(pinned, artifacts({ name, expired: false }, { name, expired: false }).get),
  )
  const truncated = artifacts({ name, expired: false })
  truncated.listing.total_count = 2
  await assert.rejects(locatePinnedSdkBytes(pinned, truncated.get))
  await assert.rejects(locatePinnedSdkBytes({ run: 'x', sha: pinned.sha }, artifacts().get))
  await assert.rejects(locatePinnedSdkBytes({ run: '123', sha: 'A'.repeat(40) }, artifacts().get))
})
