import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { githubPages } from './github-promoted-pr.mjs'
import { productionCiJobs } from './production-release.mjs'

export const stagingRuntimeCiJobs = Object.freeze([
  ...productionCiJobs,
  'arquipelago',
  'studio-python-extensions',
  'members-image',
  'molda-cenarios-e2e',
  'multiplayer-kernel',
])

/** Manual staging accepts a fully qualified internal candidate before the app wave.
 * Production continues to require main, the promoted PR and its approved IaC plan.
 */
export async function resolveStagingRuntimeSource(sha, ref, get) {
  assert(/^[a-f0-9]{40}$/.test(sha ?? ''), 'Full staging candidate SHA required')
  assert(typeof ref === 'string' && ref.startsWith('refs/heads/') && ref !== 'refs/heads/main')
  const branch = ref.slice('refs/heads/'.length)
  const head = await get(`/commits/${encodeURIComponent(branch)}`)
  assert.equal(head.sha, sha, 'Candidate branch moved')
  const staging = await get('/commits/staging')
  assert(/^[a-f0-9]{40}$/.test(staging.sha ?? ''))
  const comparison = await get(`/compare/${staging.sha}...${sha}`)
  assert(['ahead', 'identical'].includes(comparison.status), 'Candidate omits current staging')
  const runs = await githubPages(
    get,
    `/actions/workflows/ci.yml/runs?head_sha=${sha}`,
    'workflow_runs',
  )
  const run = runs
    .filter(
      (item) =>
        item.head_sha === sha &&
        item.head_branch === branch &&
        item.path === '.github/workflows/ci.yml' &&
        ['push', 'workflow_dispatch'].includes(item.event),
    )
    .sort((a, b) => b.id - a.id)[0]
  assert(run && Number.isSafeInteger(run.id) && Number.isSafeInteger(run.run_attempt))
  const jobs = await githubPages(
    get,
    `/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs`,
    'jobs',
  )
  for (const name of stagingRuntimeCiJobs) {
    const matching = jobs.filter((job) => job.name === name)
    assert.equal(matching.length, 1, `Unique CI job required: ${name}`)
    assert(
      matching[0].status === 'completed' && matching[0].conclusion === 'success',
      `CI not approved: ${name}`,
    )
  }
  return { sha, branch, staging: staging.sha, ciRun: run.id, ciAttempt: run.run_attempt }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  assert.equal(process.env.RUNTIME_TARGET, 'staging')
  assert.equal(process.env.GITHUB_REPOSITORY, 'informach/sistema-zero')
  assert.equal(process.env.GITHUB_SHA, process.env.EXPECTED_SHA)
  const get = async (path) => {
    const response = await fetch(`https://api.github.com/repos/informach/sistema-zero${path}`, {
      headers: {
        Authorization: `Bearer ${process.env.GH_TOKEN}`,
        Accept: 'application/vnd.github+json',
      },
      signal: AbortSignal.timeout(30000),
    })
    assert(response.ok, 'Staging qualification metadata unavailable')
    return response.json()
  }
  console.log(
    JSON.stringify(
      await resolveStagingRuntimeSource(process.env.EXPECTED_SHA, process.env.GITHUB_REF, get),
    ),
  )
}
