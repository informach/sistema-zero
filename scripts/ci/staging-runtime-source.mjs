import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { githubPages } from './github-promoted-pr.mjs'
import { productionCiJobs } from './production-release.mjs'

/** Jobs do CI que não provam o Worker nem o que ele serve (29/12/2026). O agregador `ci` exige
 * os tipos de todos os pacotes e os testes gerais dos pacotes (`ci-pacotes`); com as telas do Kids
 * e o desktop, eles travavam o deploy do Worker de staging por falhas de outras frentes. O que esses
 * jobs provavam do runtime (os tipos e os testes do próprio `studio-runtime`) roda no deploy, no
 * mesmo SHA e antes do provedor (`deploy-qualified-runtime.yml`). A produção continua exigindo
 * `productionCiJobs` inteiro, pelo PR promovido. */
export const stagingRuntimeExcludedCiJobs = Object.freeze(['ci', 'ci-pacotes', 'desktop-windows'])
const notRuntimeJob = (name) =>
  stagingRuntimeExcludedCiJobs.includes(name) || name.startsWith('community-kids-')

// Sem nome repetido: `multiplayer-kernel`, `ci-banco` e `ci-multiplayer` já vêm das provas de
// produção (MP-60). Sem o agregador, as partes do `ci` que alcançam o runtime entram por nome.
export const stagingRuntimeCiJobs = Object.freeze([
  ...new Set([
    ...productionCiJobs.filter((name) => !notRuntimeJob(name)),
    'ci-estudio',
    'ci-sandbox',
    'ci-demais',
    'ci-banco',
    'ci-multiplayer',
    'arquipelago',
    'studio-python-extensions',
    'members-image',
    'molda-cenarios-e2e',
    'multiplayer-kernel',
  ]),
])

/** Passos de jobs exigidos que testam só o conteúdo dos cursos, nunca o Worker nem o que ele
 * serve (29/12/2026): `bun test docs/aulas-interativas-tecnico/qa` e os tutoriais do Como Fazer.
 * Uma falha deles, de outra frente, segurava o deploy do Worker de staging. O job só passa com
 * eles reprovados se todos os outros passos dele deram certo; passo exigido pulado reprova. */
export const stagingRuntimeExcludedCiSteps = Object.freeze({
  'ci-demais': Object.freeze([
    'Testes dos cursos e guardas de vocabulário',
    'Tutoriais do Como Fazer',
  ]),
})
const runnerStep = (name) =>
  name === 'Set up job' || name === 'Complete job' || name.startsWith('Post ')

export function runtimeJobApproved(job) {
  if (job.status !== 'completed') return false
  if (job.conclusion === 'success') return true
  const excluded = stagingRuntimeExcludedCiSteps[job.name]
  if (!excluded || job.conclusion !== 'failure') return false
  const steps = Array.isArray(job.steps) ? job.steps : []
  return (
    steps.some((step) => excluded.includes(step.name) && step.conclusion === 'failure') &&
    steps.every(
      (step) =>
        excluded.includes(step.name) || runnerStep(step.name) || step.conclusion === 'success',
    )
  )
}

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
  // A staging recebe push o tempo todo e cada push cancela o CI anterior: a candidata com CI
  // completo verde costuma ficar para trás da staging antes do deploy. Atrás só vale quando
  // ela inclui a origem do último runtime publicado na staging: assim o deploy nunca desfaz o
  // que já está no ar (o runtime só sai por este fluxo, nunca pelo push da staging).
  let deployedRuntime = null
  if (comparison.status === 'behind') {
    deployedRuntime = await lastStagingRuntimeSource(get)
    assert(deployedRuntime, 'Candidate omits current staging')
    const included = await get(`/compare/${deployedRuntime}...${sha}`)
    assert(
      ['ahead', 'identical'].includes(included.status),
      'Candidate omits the runtime already deployed to staging',
    )
  } else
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
    assert(runtimeJobApproved(matching[0]), `CI not approved: ${name}`)
  }
  return {
    sha,
    branch,
    staging: staging.sha,
    deployedRuntime,
    ciRun: run.id,
    ciAttempt: run.run_attempt,
  }
}

/** Origem do último deploy bem-sucedido do runtime fora da main (staging). Um run de outra
 * finalidade que também tenha passado só deixa a regra mais estrita, nunca mais frouxa. */
export async function lastStagingRuntimeSource(get) {
  const runs = await githubPages(
    get,
    '/actions/workflows/deploy-qualified-runtime.yml/runs?status=success',
    'workflow_runs',
  )
  const last = runs
    .filter(
      (item) =>
        item.path === '.github/workflows/deploy-qualified-runtime.yml' &&
        item.event === 'workflow_dispatch' &&
        item.conclusion === 'success' &&
        item.head_branch !== 'main' &&
        Number.isSafeInteger(item.id) &&
        /^[a-f0-9]{40}$/.test(item.head_sha ?? ''),
    )
    .sort((x, y) => y.id - x.id)[0]
  return last ? last.head_sha : null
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
