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
    deployedRuntime: null,
    ciRun: 123,
    ciAttempt: 2,
  })
})
const deployed = 'd'.repeat(40)
const deployRuns =
  '/actions/workflows/deploy-qualified-runtime.yml/runs?status=success&per_page=100&page=1'
function deployRun(id, head_sha, head_branch) {
  return {
    id,
    head_sha,
    head_branch,
    path: '.github/workflows/deploy-qualified-runtime.yml',
    event: 'workflow_dispatch',
    conclusion: 'success',
  }
}
function behindFixture(runs, included = 'ahead') {
  const f = fixture()
  f.responses.set(`/compare/${staging}...${sha}`, { status: 'behind' })
  f.responses.set(deployRuns, { total_count: runs.length, workflow_runs: runs })
  f.responses.set(`/compare/${deployed}...${sha}`, { status: included })
  return f
}
test('a candidate behind staging qualifies only when it includes the runtime already deployed', async () => {
  const runs = [
    deployRun(90, 'e'.repeat(40), 'main'),
    deployRun(80, deployed, 'qa/outra-frente'),
    deployRun(70, 'f'.repeat(40), 'staging'),
  ]
  const result = await resolveStagingRuntimeSource(
    sha,
    `refs/heads/${branch}`,
    behindFixture(runs).get,
  )
  assert.equal(result.deployedRuntime, deployed)
  assert.equal(result.staging, staging)
  for (const status of ['behind', 'diverged'])
    await assert.rejects(
      resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, behindFixture(runs, status).get),
      /already deployed/,
    )
})
test('a candidate behind staging never qualifies without a previous staging deploy', async () => {
  for (const runs of [[], [deployRun(90, deployed, 'main')]])
    await assert.rejects(
      resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, behindFixture(runs).get),
      /omits current staging/,
    )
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
