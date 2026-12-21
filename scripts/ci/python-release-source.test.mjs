import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolvePythonReleaseSource } from './python-release-source.mjs'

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
