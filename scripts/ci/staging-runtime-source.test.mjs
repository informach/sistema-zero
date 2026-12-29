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
test('o Worker de staging não espera jobs que não provam o runtime; a produção continua inteira', async () => {
  const { productionCiJobs } = await import('./production-release.mjs')
  const { stagingRuntimeExcludedCiJobs } = await import('./staging-runtime-source.mjs')
  for (const name of [...stagingRuntimeExcludedCiJobs, 'typecheck-1', 'community-kids-telas-1'])
    assert(!stagingRuntimeCiJobs.includes(name), name)
  // Sem o agregador, cada parte do `ci` que alcança o runtime é exigida por nome.
  for (const name of [
    'ci-estudio',
    'ci-sandbox',
    'ci-demais',
    'ci-banco',
    'ci-multiplayer',
    'multiplayer-kernel',
    'studio-e2e-chromium-1',
    'studio-e2e-webkit-4',
    'studio-e2e-firefox-webgl',
    'multiplayer-python-browser',
    'multiplayer-rede-de-casa',
    'studio-python-extensions',
    'molda-cenarios-e2e',
  ])
    assert(stagingRuntimeCiJobs.includes(name), name)
  // Todo job de produção fica exigido no staging, menos os que só não provam o runtime.
  for (const name of productionCiJobs)
    assert(
      stagingRuntimeCiJobs.includes(name) ||
        stagingRuntimeExcludedCiJobs.includes(name) ||
        name.startsWith('community-kids-'),
      name,
    )
  assert(productionCiJobs.includes('ci') && productionCiJobs.includes('ci-pacotes'))
})
test('falha só fora do runtime (agregador, tipos gerais, pacotes, Kids) não segura o Worker', async () => {
  const f = fixture()
  f.jobs.push(
    ...['ci', 'ci-pacotes', 'typecheck-1', 'community-kids-telas-1', 'desktop-windows'].map(
      (name) => ({ name, status: 'completed', conclusion: 'failure' }),
    ),
  )
  const page = f.responses.get('/actions/runs/123/attempts/2/jobs?per_page=100&page=1')
  page.total_count = f.jobs.length
  assert.equal((await resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, f.get)).ciRun, 123)
  for (const name of ['ci-sandbox', 'ci-estudio', 'ci-demais', 'multiplayer-kernel']) {
    const g = fixture()
    g.jobs.find((job) => job.name === name).conclusion = 'failure'
    await assert.rejects(resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, g.get), /CI/)
  }
})

const passosDoDemais = (falhou) =>
  [
    'Set up job',
    'Lint (biome ci)',
    'Conferir cópias dos motores que abrem a partida no Pro',
    'Testes dos cursos e guardas de vocabulário',
    'Tutoriais do Como Fazer',
    'Post Run actions/setup-node@v4',
    'Complete job',
  ].map((name) => ({
    name,
    conclusion:
      name === falhou
        ? 'failure'
        : name === 'Tutoriais do Como Fazer' || name.startsWith('Post ')
          ? 'skipped'
          : 'success',
  }))
function demaisReprovado(steps) {
  const f = fixture()
  Object.assign(
    f.jobs.find((job) => job.name === 'ci-demais'),
    { conclusion: 'failure', steps },
  )
  return f
}
test('falha só nos testes dos cursos não segura o Worker; qualquer outro passo do ci-demais segura', async () => {
  const ok = demaisReprovado(passosDoDemais('Testes dos cursos e guardas de vocabulário'))
  assert.equal((await resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, ok.get)).ciRun, 123)
  for (const falhou of [
    'Lint (biome ci)',
    'Conferir cópias dos motores que abrem a partida no Pro',
  ])
    await assert.rejects(
      resolveStagingRuntimeSource(
        sha,
        `refs/heads/${branch}`,
        demaisReprovado(passosDoDemais(falhou)).get,
      ),
      /CI not approved: ci-demais/,
    )
  // Passo exigido pulado, job sem passos, cancelado ou estourado no tempo também seguram.
  const pulado = passosDoDemais('Testes dos cursos e guardas de vocabulário')
  pulado[1].conclusion = 'skipped'
  for (const f of [demaisReprovado(pulado), demaisReprovado([])])
    await assert.rejects(
      resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, f.get),
      /ci-demais/,
    )
  for (const conclusion of ['cancelled', 'timed_out']) {
    const f = demaisReprovado(passosDoDemais('Testes dos cursos e guardas de vocabulário'))
    f.jobs.find((job) => job.name === 'ci-demais').conclusion = conclusion
    await assert.rejects(
      resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, f.get),
      /ci-demais/,
    )
  }
  // A exclusão vale só no ci-demais: o mesmo passo reprovado em outro job segura.
  const outro = fixture()
  Object.assign(
    outro.jobs.find((job) => job.name === 'ci-estudio'),
    {
      conclusion: 'failure',
      steps: passosDoDemais('Testes dos cursos e guardas de vocabulário'),
    },
  )
  await assert.rejects(
    resolveStagingRuntimeSource(sha, `refs/heads/${branch}`, outro.get),
    /ci-estudio/,
  )
})
test('os passos excluídos existem no ci-demais e só rodam o conteúdo dos cursos', async () => {
  const { readFileSync } = await import('node:fs')
  const { stagingRuntimeExcludedCiSteps } = await import('./staging-runtime-source.mjs')
  const ci = readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8')
  const demais = ci.slice(ci.indexOf('\n  ci-demais:'), ci.indexOf('\n  arquipelago:'))
  assert(demais.length > 100)
  const runs = {
    'Testes dos cursos e guardas de vocabulário': 'bun test docs/aulas-interativas-tecnico/qa',
    'Tutoriais do Como Fazer': 'bun docs/como-fazer/validar.ts',
  }
  assert.deepEqual(Object.keys(stagingRuntimeExcludedCiSteps), ['ci-demais'])
  for (const name of stagingRuntimeExcludedCiSteps['ci-demais'])
    assert(demais.includes(`- name: ${name}\n        run: ${runs[name]}\n`), name)
})
