import { execFileSync } from 'node:child_process'
import {
  appendFileSync,
  closeSync,
  fsyncSync,
  ftruncateSync,
  openSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { pathToFileURL } from 'node:url'
import { kidsJourneyTargets, productionApplicationIds } from '../release/kids-journey-targets.mjs'
import { findPromotedPullRequest, githubPages as pages } from './github-promoted-pr.mjs'
import {
  createRailwayPorts,
  describeKidsJourneyRolloutFailure,
  prepareSsh,
  runKidsJourneyRollout,
} from './kids-journey-rollout.mjs'
import { runConfig, validateProductionRolloutPlan } from './railway-config.mjs'

const shaPattern = /^[a-f0-9]{40}$/
// Match the canonical per-deployment build/retirement budget. The outer wave
// remains bounded below the workflow's 180 minutes.
export const PRODUCTION_APPLICATION_TIMEOUT_MS = 60 * 60 * 1000
/**
 * MP-60: as provas do Multiplayer que uma release de produção exige, cada uma com os jobs do
 * `ci.yml` que a produzem (na mesma tentativa do PR promovido). Prova sem job verde não existe:
 * pulado, cancelado, em andamento, repetido ou de outro run reprova.
 */
export const productionMultiplayerProofs = Object.freeze({
  // Protocolo, regras, cliente e os contratos HTTP/HMAC entre o serviço, a borda e o Members (MP-56).
  'multiplayer-contracts': Object.freeze(['ci-multiplayer', 'ci-pacotes']),
  // Direitos, cotas e as 10 000 intercalações das salas no Postgres real (MP-09/11/56).
  'multiplayer-sql-rights': Object.freeze(['ci-banco', 'ci-multiplayer']),
  // Socket pela borda, várias réplicas, drenagem, cerca e retomada pelo diário (MP-20/23/24).
  'multiplayer-wss-recovery': Object.freeze(['ci-multiplayer']),
  // Kernel reproduzível da fonte, lock e ABI, e a paridade entre os hosts (MP-01/05/06/07).
  'multiplayer-kernel-parity': Object.freeze(['multiplayer-kernel', 'ci-multiplayer']),
  // As telas nos três navegadores: online, modos, Python e aparelhos (MP-21/22/45/57), a sala do
  // jogo do Mural e a do adulto pelo Família (MP-45) e a tela de cada exemplo de referência pela
  // galeria da equipe, em duas partes por navegador (MP-51).
  'multiplayer-browser-matrix': Object.freeze([
    'multiplayer-online-browser',
    'multiplayer-online-modos',
    'multiplayer-python-browser',
    'multiplayer-dispositivos',
    'multiplayer-mural-familia',
    'multiplayer-exemplos-chromium-1',
    'multiplayer-exemplos-chromium-2',
    'multiplayer-exemplos-firefox-1',
    'multiplayer-exemplos-firefox-2',
    'multiplayer-exemplos-webkit-1',
    'multiplayer-exemplos-webkit-2',
  ]),
  // O pacote local com as wheels reais nos três sistemas (MP-49) e, no ambiente simulado, o botão
  // "Baixar o código" nos três navegadores com os zips baixados rodando, quatro computadores numa
  // rede Docker sem internet (queda e volta, hash do kernel por tick) e o Raylib com janela no Mac;
  // e os exemplos de referência Python baixados, jogados no pacote local nos três sistemas (MP-51).
  'multiplayer-native-matrix': Object.freeze([
    'multiplayer-pacote-local-ubuntu-24.04',
    'multiplayer-pacote-local-windows-latest',
    'multiplayer-pacote-local-macos-latest',
    'multiplayer-baixar-fonte',
    'multiplayer-rede-de-casa',
    'multiplayer-raylib-mac',
    'multiplayer-exemplos-nativo-ubuntu-24.04',
    'multiplayer-exemplos-nativo-windows-latest',
    'multiplayer-exemplos-nativo-macos-latest',
  ]),
  // Artefatos do lançamento iguais ao manifesto, do mesmo lock, com licenças, dependências e a
  // varredura de segredos (MP-53), montados no job do pacote local de cada sistema.
  'multiplayer-artifact-integrity': Object.freeze([
    'multiplayer-pacote-local-ubuntu-24.04',
    'multiplayer-pacote-local-windows-latest',
    'multiplayer-pacote-local-macos-latest',
  ]),
})

const legacyProductionCiJobs = [
  'ci',
  'desktop-windows',
  'studio-storage-macos',
  'community-kids-e2e',
  'community-kids-telas-1',
  'community-kids-telas-2',
  'community-kids-telas-3',
  'community-kids-telas-4',
  'community-kids-telas-5',
  'community-kids-scenes',
  'studio-e2e-chromium-1',
  'studio-e2e-chromium-2',
  'studio-e2e-chromium-3',
  'studio-e2e-chromium-4',
  'studio-e2e-firefox-1',
  'studio-e2e-firefox-2',
  'studio-e2e-firefox-webgl',
  'studio-e2e-webkit-1',
  'studio-e2e-webkit-2',
  'studio-e2e-webkit-3',
  'studio-e2e-webkit-4',
]

export const productionCiJobs = Object.freeze([
  ...new Set([...legacyProductionCiJobs, ...Object.values(productionMultiplayerProofs).flat()]),
])

/**
 * MP-60: os jobs exigidos de UMA tentativa do CI. Cada nome precisa aparecer uma vez, concluído com
 * sucesso e no mesmo run; o que falta diz também as provas do Multiplayer que ficaram sem job.
 */
export function qualifyProductionRelease({ runId, jobs }) {
  const failedJobs = productionCiJobs.filter((name) => {
    const matches = jobs.filter((job) => job.name === name)
    return (
      matches.length !== 1 ||
      matches[0].status !== 'completed' ||
      matches[0].conclusion !== 'success' ||
      matches[0].run_id !== runId
    )
  })
  const missingProofs = Object.entries(productionMultiplayerProofs)
    .filter(([, required]) => required.some((name) => failedJobs.includes(name)))
    .map(([proof]) => proof)
  return { allowed: failedJobs.length === 0, failedJobs, missingProofs }
}

/** No Railway provider is touched until the promoted tree, CI attempt and PR plan are proven. */
export async function resolveProductionSource(sha, get) {
  if (!shaPattern.test(sha ?? '')) throw new Error('SHA completo obrigatório')
  const main = await get('/commits/main')
  if (main.sha !== sha || !shaPattern.test(main.commit?.tree?.sha ?? ''))
    throw new Error('Main difere do SHA aprovado')
  const pr = await findPromotedPullRequest(sha, get)
  const head = await get(`/commits/${pr.head.sha}`)
  if (head.sha !== pr.head.sha || head.commit?.tree?.sha !== main.commit.tree.sha)
    throw new Error('Árvore promovida difere da árvore aprovada no PR')
  const runs = await pages(
    get,
    `/actions/workflows/ci.yml/runs?event=pull_request&head_sha=${pr.head.sha}`,
    'workflow_runs',
  )
  const run = runs
    .filter(
      (candidate) =>
        candidate.path === '.github/workflows/ci.yml' &&
        candidate.event === 'pull_request' &&
        candidate.head_sha === pr.head.sha &&
        (candidate.pull_requests?.some((pull) => pull.number === pr.number) ||
          // GitHub can clear this association after merge. The exact internal
          // branch/repository still bind this run to the already-proven PR head.
          (Array.isArray(candidate.pull_requests) &&
            candidate.pull_requests.length === 0 &&
            typeof pr.head.ref === 'string' &&
            pr.head.ref.length > 0 &&
            candidate.head_branch === pr.head.ref &&
            candidate.head_repository?.full_name === 'informach/sistema-zero')),
    )
    .sort((a, b) => b.id - a.id)[0]
  if (
    !run ||
    !Number.isSafeInteger(run.id) ||
    !Number.isSafeInteger(run.run_attempt) ||
    run.status !== 'completed' ||
    run.conclusion !== 'success'
  )
    throw new Error('Última tentativa CI do PR não está verde')
  const jobs = await pages(get, `/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs`, 'jobs')
  const qualification = qualifyProductionRelease({ runId: run.id, jobs })
  if (!qualification.allowed)
    throw new Error(
      `Jobs da mesma tentativa CI não foram qualificados: ${qualification.failedJobs.join(', ')}${
        qualification.missingProofs.length
          ? ` (provas do Multiplayer ausentes: ${qualification.missingProofs.join(', ')})`
          : ''
      }`,
    )
  const name = `railway-production-plan-${pr.head.sha}`
  const artifacts = await pages(get, `/actions/artifacts?name=${name}`, 'artifacts')
  for (const artifact of artifacts
    .filter(
      (entry) =>
        entry.name === name &&
        entry.expired === false &&
        entry.workflow_run?.head_sha === pr.head.sha,
    )
    .sort((a, b) => b.id - a.id)) {
    const planRun = await get(`/actions/runs/${artifact.workflow_run.id}`)
    if (
      planRun.path !== '.github/workflows/railway-config.yml' ||
      planRun.event !== 'pull_request' ||
      planRun.head_sha !== pr.head.sha ||
      planRun.status !== 'completed' ||
      planRun.conclusion !== 'success'
    )
      continue
    if (!Number.isSafeInteger(artifact.id) || !Number.isSafeInteger(planRun.id))
      throw new Error('Identidade do plano inválida')
    return {
      kind: 'production-promoted-source',
      sha,
      approvedHead: pr.head.sha,
      tree: main.commit.tree.sha,
      ci: { run: run.id, attempt: run.run_attempt, passedJobs: productionCiJobs.length },
      planArtifact: { id: artifact.id, run: planRun.id },
    }
  }
  throw new Error('Plano aprovado do mesmo PR não encontrado')
}

export function selectProductionServices(csv, ids) {
  if (typeof csv !== 'string' || !csv.trim() || csv === 'all')
    throw new Error('Onda explícita obrigatória')
  const selected = csv.split(',').map((value) => value.trim())
  if (
    selected.some((value) => !Object.hasOwn(ids, value)) ||
    new Set(selected).size !== selected.length
  )
    throw new Error('Serviço desconhecido ou duplicado')
  if (selected.includes('members') !== selected.includes('auth'))
    throw new Error('Members e Auth devem participar juntos da onda canônica')
  return selected
}

/** A first deployment is deliberate and closed to explicitly provisioned services. */
export function selectInitialProductionApplications(
  value,
  services,
  gameValue = false,
  platform = false,
) {
  const result = []
  for (const [choice, service] of [
    [value, 'live-recorder'],
    [gameValue, 'arquipelago-api'],
  ]) {
    if (choice === undefined || choice === false || choice === 'false' || choice === '') continue
    if ((choice !== true && choice !== 'true') || !services.includes(service))
      throw new Error('Inicialização explícita exige o serviço selecionado')
    result.push(service)
  }
  if (platform === true || platform === 'true') {
    const requested = services.filter((name) =>
      ['institutions', 'ai', 'multiplayer', 'escola'].includes(name),
    )
    if (!requested.length) throw new Error('Inicialização da plataforma sem serviço novo')
    result.push(...requested)
  } else if (
    platform !== undefined &&
    platform !== false &&
    platform !== '' &&
    platform !== 'false'
  )
    throw new Error('Inicialização da plataforma inválida')
  return result
}

/** One owner; apps cannot be scheduled by this function before the backend barrier. */
export async function runProductionRelease(input, ports) {
  if (!shaPattern.test(input.sha ?? '')) throw new Error('SHA inválido')
  const services = selectProductionServices(input.services, ports.ids)
  const initialApplications = selectInitialProductionApplications(
    input.initializeRecorder,
    services,
    input.initializeArquipelago,
    input.initializePlatform,
  )
  validateProductionRolloutPlan(input.plan)
  const deadline = ports.now() + 175 * 60 * 1000
  const bounded = async (operation) => {
    if (ports.now() >= deadline) throw new Error('Onda produção excedeu o prazo')
    const value = await operation()
    if (ports.now() >= deadline) throw new Error('Onda produção excedeu o prazo')
    return value
  }
  await bounded(() => ports.checkSource())
  await bounded(() => ports.backend.requireNativeDisabled(Object.keys(ports.ids), deadline))
  // O gateway novo já terá a URL do jogo: sem jogo selecionado, exigir um ativo saudável.
  const inventory = services.includes('api-gateway')
    ? [...new Set([...services, 'arquipelago-api'])]
    : services
  await bounded(() => ports.backend.preflightApplications(inventory, deadline, initialApplications))
  await bounded(() => ports.backend.preflight(deadline))
  // This operation is readonly: nonempty config is refused above and again by runConfig.
  await bounded(() => ports.checkConfiguration())
  const deployments = []
  async function publishPhase(phase, phaseDeadline) {
    const acknowledged = []
    let dispatchFailure
    try {
      for (const name of phase) {
        if (ports.now() >= phaseDeadline) throw new Error('Onda de apps excedeu o prazo')
        const deployment = { name, id: await ports.backend.deploy(name, phaseDeadline) }
        deployments.push(deployment)
        acknowledged.push(deployment)
      }
    } catch (error) {
      dispatchFailure = error
    }
    // Wait for every ACK we own even if another owned operation fails. No cancel/retry.
    const results = await Promise.allSettled(
      acknowledged.map(({ name, id }) => ports.backend.waitRetired(name, id, phaseDeadline)),
    )
    if (dispatchFailure) throw dispatchFailure
    const failure = results.find((result) => result.status === 'rejected')
    if (failure) throw failure.reason
  }
  // The selected mission producer must send the pinned private context before
  // the new Members consumer becomes authoritative. Retirement failure stops here.
  if (services.includes('arquipelago-api')) {
    await bounded(() =>
      publishPhase(
        ['arquipelago-api'],
        Math.min(deadline, ports.now() + PRODUCTION_APPLICATION_TIMEOUT_MS),
      ),
    )
  }
  const mode = services.includes('members') ? 'deploy' : 'verify'
  // Lote FC2: sem o bootstrap da Jornada Kids, a barreira é a ordem Members → Auth retirados
  // (`deployed`) ou, numa onda só de apps, o preflight readonly dos dois (`verified`), com o commit
  // do Members ativo ancestral deste SHA (`verifyActive` → `gitIsAncestor`; o workflow faz o
  // checkout com o histórico inteiro).
  const barrier = await bounded(() =>
    runKidsJourneyRollout({ mode, sha: input.sha, deadline }, ports.backend),
  )
  if (barrier.status !== (mode === 'deploy' ? 'deployed' : 'verified'))
    throw new Error('Barreira canônica de produção ausente')
  ports.log({ stage: 'BACKEND_BARRIER_PASSED', backendBarrier: barrier.status })
  const apps = services.filter((name) => !['members', 'auth', 'arquipelago-api'].includes(name))
  // Queue, build, healthcheck and retirement share this budget, as in staging.
  // Keep the whole-wave deadline authoritative even after a long backend barrier.
  const appDeadline = Math.min(deadline, ports.now() + PRODUCTION_APPLICATION_TIMEOUT_MS)
  const commercialBackends = new Set(['catalog', 'payments', 'referrals', 'institutions', 'ai'])
  // MP-60: o serviço de salas lê o Members novo (quem hospeda, direitos, avisos) e a borda e os apps
  // novos falam com ele: sobe depois da barreira do Members e é retirado antes deles.
  const roomServices = new Set(['multiplayer'])
  const phases = [
    apps.filter((name) => commercialBackends.has(name)),
    apps.filter((name) => roomServices.has(name)),
    apps.filter((name) => !commercialBackends.has(name) && !roomServices.has(name)),
  ]
  // The Admin must not send community filters to a previous backend version.
  // Retire old commercial readers/writers before starting dependent applications.
  for (const phase of phases) {
    await publishPhase(phase, appDeadline)
  }
  // Native reads may wait for quota; main must still match after that wait.
  await bounded(() => ports.backend.requireNativeDisabled(Object.keys(ports.ids), deadline))
  await bounded(() => ports.checkSource())
  return {
    state: 'PRODUCTION_WAVE_PASSED',
    sha: input.sha,
    target: 'production',
    environment: kidsJourneyTargets.production.environment,
    backendBarrier: barrier.status,
    deployments,
    initialApplications,
  }
}

function githubReader(env) {
  if (!env.GH_TOKEN || env.GITHUB_REPOSITORY !== 'informach/sistema-zero')
    throw new Error('Contexto GitHub inválido')
  return async (path) => {
    const response = await fetch(`https://api.github.com/repos/informach/sistema-zero${path}`, {
      headers: {
        authorization: `Bearer ${env.GH_TOKEN}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
      },
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error('Leitura GitHub recusada')
    return response.json()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let ssh
  let record
  let persist
  try {
    const [mode, sha, services, planPath] = process.argv.slice(2)
    if (
      !['source', 'deploy'].includes(mode) ||
      (mode === 'source' ? process.argv.length !== 4 : process.argv.length !== 6) ||
      process.env.GITHUB_REF !== 'refs/heads/main'
    )
      throw new Error('Dispatch explícito de main obrigatório')
    if (
      !shaPattern.test(sha ?? '') ||
      execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 5000 }).trim() !== sha
    )
      throw new Error('Checkout difere do SHA aprovado')
    const get = githubReader(process.env)
    const source = await resolveProductionSource(sha, get)
    if (mode === 'source') {
      if (!process.env.GITHUB_OUTPUT) throw new Error('Saída GitHub ausente')
      appendFileSync(
        process.env.GITHUB_OUTPUT,
        `plan_id=${source.planArtifact.id}\nplan_run=${source.planArtifact.run}\n`,
      )
      console.log(JSON.stringify(source))
    } else {
      const ids = productionApplicationIds(process.env)
      const selected = selectProductionServices(services, ids)
      const initialApplications = selectInitialProductionApplications(
        process.env.INITIALIZE_RECORDER,
        selected,
        process.env.INITIALIZE_ARQUIPELAGO,
        process.env.INITIALIZE_PLATFORM,
      )
      const plan = JSON.parse(readFileSync(planPath, 'utf8'))
      validateProductionRolloutPlan(plan)
      record = {
        kind: 'production-owned-release',
        source,
        state: 'PREPARING',
        initialApplications,
        events: [],
      }
      writeFileSync('production-manifest.json', JSON.stringify(record), { flag: 'wx', mode: 0o600 })
      persist = () => {
        const fd = openSync('production-manifest.json', 'r+')
        try {
          const text = `${JSON.stringify(record, null, 2)}\n`
          writeFileSync(fd, text)
          ftruncateSync(fd, Buffer.byteLength(text))
          fsyncSync(fd)
        } finally {
          closeSync(fd)
        }
      }
      const log = (event) => {
        if (record.events.length >= 20000) throw new Error('Limite do journal excedido')
        record.events.push({ ...event, at: new Date().toISOString() })
        persist()
      }
      const freshMain = async () => {
        if ((await get('/commits/main')).sha !== sha)
          throw new Error('Main avançou; parar novas mutações')
      }
      ssh = prepareSsh(process.env)
      const backend = createRailwayPorts(sha, process.env, ssh.identity, {
        target: 'production',
        applications: true,
        log,
        async beforeDeploy(service, deadline) {
          await backend.requireNativeDisabled([service], deadline)
          await freshMain()
        },
      })
      const result = await runProductionRelease(
        {
          sha,
          services,
          plan,
          initializeRecorder: process.env.INITIALIZE_RECORDER,
          initializeArquipelago: process.env.INITIALIZE_ARQUIPELAGO,
          initializePlatform: process.env.INITIALIZE_PLATFORM,
        },
        {
          ids,
          backend,
          now: backend.now,
          log,
          checkSource: freshMain,
          checkConfiguration: () => runConfig('check', 'production', planPath),
        },
      )
      Object.assign(record, result)
      persist()
      console.log(JSON.stringify(result))
    }
  } catch (error) {
    if (record && persist) {
      record.state = 'FAILED'
      record.failure = describeKidsJourneyRolloutFailure(error)
      persist()
    }
    console.error(
      JSON.stringify({
        kind: 'production-release-refused',
        ...describeKidsJourneyRolloutFailure(error),
      }),
    )
    process.exitCode = 1
  } finally {
    ssh?.dispose()
  }
}
