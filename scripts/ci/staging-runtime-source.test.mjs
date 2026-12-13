import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveStagingRuntimeSource, stagingRuntimeCiJobs } from './staging-runtime-source.mjs'

const sha = 'a'.repeat(40),
  staging = 'b'.repeat(40),
  branch = 'feat/objective-candidate'
function fixture() {
  const jobs = stagingRuntimeCiJobs.map((name) => ({
    name,
    status: 'completed',
    conclusion: 'success',
  }))
  const run = {
    id: 123,
    run_attempt: 2,
    head_sha: sha,
    head_branch: branch,
    path: '.github/workflows/ci.yml',
    event: 'workflow_dispatch',
  }
  const responses = new Map([
    [`/commits/${encodeURIComponent(branch)}`, { sha }],
    ['/commits/staging', { sha: staging }],
    [`/compare/${staging}...${sha}`, { status: 'ahead' }],
    [
      `/actions/workflows/ci.yml/runs?head_sha=${sha}&per_page=100&page=1`,
      { total_count: 1, workflow_runs: [run] },
    ],
    ['/actions/runs/123/attempts/2/jobs?per_page=100&page=1', { total_count: jobs.length, jobs }],
  ])
  return {
    jobs,
    run,
    responses,
    get: async (path) => {
      assert(responses.has(path), `Unexpected qualification query: ${path}`)
      return responses.get(path)
    },
  }
}
test('manual staging binds all CI jobs to one attempt and includes the live staging source', async () => {
  const f = fixture()
  assert.deepEqual(await resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, f.get), {
    sha,
    branch,
    staging,
    ciRun: 123,
    ciAttempt: 2,
  })
})
test('rejects a moved branch and a candidate missing another front', async () => {
  for (const scenario of ['branch', 'staging']) {
    const f = fixture()
    f.responses.set(
      scenario === 'branch'
        ? `/commits/${encodeURIComponent(branch)}`
        : `/compare/${staging}...${sha}`,
      scenario === 'branch' ? { sha: 'c'.repeat(40) } : { status: 'diverged' },
    )
    await assert.rejects(resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, f.get))
  }
})
test('a failed, running, skipped, duplicated or missing CI job never qualifies', async () => {
  for (const scenario of ['failure', 'running', 'skipped', 'duplicate', 'missing']) {
    const f = fixture()
    if (scenario === 'missing') f.jobs.pop()
    else if (scenario === 'duplicate') f.jobs.push({ ...f.jobs[0] })
    else if (scenario === 'running') f.jobs[0].status = 'in_progress'
    else f.jobs[0].conclusion = scenario
    const page = f.responses.get('/actions/runs/123/attempts/2/jobs?per_page=100&page=1')
    page.total_count = f.jobs.length
    await assert.rejects(
      resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, f.get),
      /CI|Unique/,
    )
  }
})
test('production and pull-request refs cannot use the staging source gate', async () => {
  for (const ref of ['refs/heads/main', 'refs/pull/12/merge'])
    await assert.rejects(resolveStagingRuntimeSource(sha, ref, fixture().get))
})
