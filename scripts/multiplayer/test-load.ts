/**
 * MP-58: a certificação de carga, o soak e o caos do Multiplayer. Só no Linux do GitHub Actions
 * (workflow `multiplayer-carga.yml`), nunca nesta máquina nem contra a staging: a pilha inteira
 * nasce aqui (Postgres, Redis e S3 local em contêineres, nós e bordas em processos próprios).
 *
 *   bun --no-env-file scripts/multiplayer/test-load.ts --mode carga --out .cache/multiplayer-carga
 *   bun --no-env-file scripts/multiplayer/test-load.ts --mode soak --soak-seconds 19800 --out ...
 *   bun --no-env-file scripts/multiplayer/test-load.ts --mode caos --out ...
 *   bun --no-env-file scripts/multiplayer/test-load.ts --mode diario --out ...
 *   bun --no-env-file scripts/multiplayer/test-load.ts --mode rollback --n1 .cache/n-1 --out ...
 *   bun --no-env-file scripts/multiplayer/test-load.ts --mode deltas --out ...
 *
 * MP-58 (deltas): os jogadores falam o protocolo 2 (pedem deltas, como o SDK novo); `--protocolo 1`
 * faz todos receberem o retrato inteiro em toda entrega (como antes). O modo `deltas` mede o antes e
 * o depois na MESMA máquina e na mesma pilha: cada cenário com o protocolo 1 e depois com o 2.
 *
 * Grava o JSON bruto (amostras, histogramas, memória, contadores) e um resumo em Markdown; o
 * avaliador (`packages/multiplayer/load/report.ts`) decide cada orçamento.
 */
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { cpus, tmpdir, totalmem } from 'node:os'
import { join, resolve } from 'node:path'
import { CHAOS_CASES } from '../../packages/multiplayer/load/chaos'
import {
  evaluateLoadReport,
  histogramQuantile,
  type LoadEvaluation,
  type StageReport,
} from '../../packages/multiplayer/load/report'
import { runRollback } from '../../packages/multiplayer/load/rollback'
import type { ScenarioName } from '../../packages/multiplayer/load/scenarios'
import { LoadStack } from '../../packages/multiplayer/load/stack'
import { runStage, type StageExtra, type StageSpec } from '../../packages/multiplayer/load/stage'
import {
  COST_TARIFFS,
  costOf,
} from '../../packages/multiplayer/src/infrastructure/observability/cost'
import { loadCommittedKernel } from '../../packages/multiplayer/src/infrastructure/simulation/committed-kernel'
import { KERNEL_PROCESSES_PER_NODE } from '../../packages/multiplayer/src/infrastructure/simulation/process-pool'
import { readQualifiedKernel } from './qualified-kernel'

const argument = (name: string, fallback?: string) => {
  const index = process.argv.indexOf(`--${name}`)
  return index > 0 ? process.argv[index + 1] : fallback
}
const mode = argument('mode', 'carga') as
  | 'carga'
  | 'soak'
  | 'caos'
  | 'diario'
  | 'rollback'
  | 'deltas'
const protocol = Number(argument('protocolo', '2')) === 1 ? 1 : 2
const outDir = resolve(argument('out', '.cache/multiplayer-carga')!)
/**
 * Diagnóstico do soak: `arquivo` guarda os checkpoints num diretório comum aos nós, sem o S3 local
 * (o mesmo `FileCheckpointStore` dos testes), para separar a memória do cliente S3 da do resto.
 */
const storage = argument('armazenamento', 's3') === 'arquivo' ? 'arquivo' : 's3'
const duration = Number(argument('duration', '180'))
const levels = (argument('rooms', '4,8,10,20,30,100') ?? '').split(',').map(Number)
const workers = Number(argument('workers', '3'))
await mkdir(outDir, { recursive: true })

if (process.env.MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL === '1') await readQualifiedKernel()
const kernel = await loadCommittedKernel()

interface StageOutcome {
  report: StageReport
  extra: StageExtra
  evaluation: LoadEvaluation
  config?: Record<string, unknown>
}
const outcomes: StageOutcome[] = []

async function withStack<T>(work: (stack: LoadStack) => Promise<T>, nodes = 2): Promise<T> {
  const stack = await LoadStack.create()
  const checkpointDir =
    storage === 'arquivo' ? await mkdtemp(join(tmpdir(), 'mp-carga-checkpoints-')) : null
  try {
    for (const name of ['a', 'b', 'c', 'd'].slice(0, nodes)) {
      const node = await stack.startNode(name, checkpointDir ? { checkpointDir } : {})
      await stack.startGateway(name, node)
    }
    return await work(stack)
  } finally {
    await stack.dispose()
  }
}

async function stage(stack: LoadStack, spec: StageSpec, config?: Record<string, unknown>) {
  process.stdout.write(`\n▶ ${spec.name} (${spec.rooms} salas, ${spec.durationSeconds} s)\n`)
  let result: Awaited<ReturnType<typeof runStage>>
  try {
    result = await runStage(stack, spec, outDir)
  } finally {
    // O registro de cada nó vai junto com o relatório (as recusas e quedas com o motivo).
    for (const [name, node] of stack.nodes)
      await writeFile(join(outDir, `${spec.name}-${name}.log`), `${node.stderr.join('\n')}\n`)
  }
  const evaluation = evaluateLoadReport({ formatVersion: 1, stages: [result.report] })
  const outcome = {
    report: result.report,
    extra: result.extra,
    evaluation,
    ...(config ? { config } : {}),
  }
  outcomes.push(outcome)
  process.stdout.write(`${summaryLine(outcome)}\n`)
  for (const failure of evaluation.failures)
    process.stdout.write(
      `   ✗ ${failure.stage} · ${failure.budget}: ${failure.value} (limite ${failure.limit})\n`,
    )
  return outcome
}

const scenarioSpec = (
  scenario: ScenarioName | 'mix',
  rooms: number,
  extra: Partial<StageSpec> = {},
): StageSpec => ({
  name: `${scenario}@${rooms}`,
  scenario,
  rooms,
  durationSeconds: duration,
  warmupSeconds: 20,
  workers: Math.min(workers, rooms),
  concurrency: 6,
  protocol,
  ...extra,
})

const fmt = (value: number | null | undefined, digits = 1) =>
  value === null || value === undefined || !Number.isFinite(value) ? '—' : value.toFixed(digits)

function summaryLine(outcome: StageOutcome): string {
  const metrics = outcome.evaluation.stages[0]!
  return `   ${outcome.evaluation.passed ? '✓' : '✗'} Hz ${fmt(outcome.report.achievedHz)} · CPU/tick p95 ${JSON.stringify(metrics.kernelWorkP95Ms)} · laço p99 ${fmt(metrics.eventLoopP99Ms)} ms · admissão p95 ${fmt(metrics.admissionP95Ms, 0)} ms · ACK p95 ${fmt(metrics.ackP95Ms, 0)} ms`
}

let certification: Record<string, unknown> | null = null

if (mode === 'carga') {
  await withStack(async (stack) => {
    const sustained = new Map<string, number>()
    // O orçamento de CPU por tick é do JOGO (uma sala custa o mesmo com 4 ou com 100 salas); a
    // capacidade é decidida pelos orçamentos que crescem com a carga (laço, admissão, saída,
    // memória). Os dois vão ao relatório; o número de salas segue o menor gargalo de capacidade.
    const cpuGate = new Map<string, { passed: boolean; p95: Record<string, number | null> }>()
    for (const scenario of ['coop-2d', 'turnos-privados', 'acao-3d-limite', 'mix'] as const) {
      sustained.set(scenario, 0)
      for (const rooms of levels) {
        const outcome = await stage(stack, scenarioSpec(scenario, rooms))
        // Os invariantes nunca podem falhar, em nenhum nível (não é questão de carga).
        const broken = outcome.evaluation.failures.filter((failure) =>
          /perdidas|dois donos|slot|cota/.test(failure.budget),
        )
        if (broken.length) throw new Error(`Invariante violado em ${outcome.report.name}`)
        const cpu = outcome.evaluation.failures.filter((failure) =>
          /CPU por tick/.test(failure.budget),
        )
        const metrics = outcome.evaluation.stages[0]!
        const previous = cpuGate.get(scenario)
        cpuGate.set(scenario, {
          passed: (previous?.passed ?? true) && cpu.length === 0,
          p95: {
            ...previous?.p95,
            [`${rooms}`]: Math.max(
              ...Object.values(metrics.kernelWorkP95Ms).map(
                (value) => value ?? Number.POSITIVE_INFINITY,
              ),
            ),
          },
        })
        if (outcome.evaluation.failures.length > cpu.length) break
        sustained.set(scenario, rooms)
      }
    }
    // O limite é o menor gargalo (não a CPU média): o pior cenário decide.
    const sustainable = Math.min(...sustained.values())
    certification = {
      topology: `${stack.nodes.size} nós, ${KERNEL_PROCESSES_PER_NODE} processos de kernel por nó, ${cpus().length} vCPU e ${(totalmem() / 1e9).toFixed(1)} GB no runner (todos os processos, banco, Redis, R2 falso, bordas e jogadores na mesma máquina)`,
      sustainedByScenario: Object.fromEntries(sustained),
      sustainableRooms: sustainable,
      recommendedMaxActiveRooms: Math.floor(sustainable * 0.7),
      cpuPerTickGate: Object.fromEntries(cpuGate),
    }
    // Repete o maior cenário sustentável (o mix no nível certificado).
    if (sustainable > 0)
      await stage(stack, {
        ...scenarioSpec('mix', sustainable),
        name: `repeticao-mix@${sustainable}`,
      })
  })
}

if (mode === 'soak') {
  const seconds = Number(argument('soak-seconds', '19800'))
  const rooms = Number(argument('soak-rooms', '8'))
  await withStack(async (stack) => {
    await stage(stack, {
      ...scenarioSpec('mix', rooms),
      name: `soak-mix@${rooms}`,
      durationSeconds: seconds,
      warmupSeconds: 60,
      soak: true,
      memoryEverySeconds: 30,
      heapEverySeconds: Number(argument('heap-every', '0')),
    })
  })
}

if (mode === 'caos') {
  await withStack(async (stack) => {
    for (const [kind, chaos] of Object.entries(CHAOS_CASES)) {
      if (kind === 'relogio-desalinhado') {
        // O nó B volta com o relógio 4 s adiantado (mesma porta: a borda dele continua valendo).
        const port = stack.nodes.get('b')!.port
        await stack.stopNode('b', 'SIGTERM')
        await stack.startNode('b-adiantado', { port, clockSkewMs: 4_000 })
      }
      await stage(stack, {
        ...scenarioSpec('mix', 4),
        name: `caos-${kind}`,
        durationSeconds: 130,
        warmupSeconds: 5,
        chaos,
      })
      if (kind === 'relogio-desalinhado' && !stack.nodes.has('b')) {
        const port = (stack.nodes.get('b-adiantado') ?? { port: 0 }).port
        await stack.stopNode('b-adiantado', 'SIGTERM')
        await stack.startNode('b', port ? { port } : {})
      }
      // Cada falha começa com os dois nós de pé (um nó que morreu na falha anterior volta).
      for (const name of [...stack.nodes.keys()])
        if (await stack.ensureAlive(name))
          process.stdout.write(`   ↻ o nó ${name} tinha saído e voltou na mesma porta\n`)
    }
  })
}

if (mode === 'deltas') {
  // O antes e o depois dos deltas, na mesma pilha: cada cenário com o retrato inteiro em toda
  // entrega (protocolo 1) e com deltas (protocolo 2). Mesmo número de salas, mesma duração.
  const rooms = Number(argument('deltas-salas', '8'))
  await withStack(async (stack) => {
    for (const scenario of ['coop-2d', 'acao-3d-limite', 'turnos-privados', 'mix'] as const)
      for (const version of [1, 2] as const)
        await stage(stack, {
          ...scenarioSpec(scenario, scenario === 'acao-3d-limite' ? Math.min(rooms, 4) : rooms),
          name: `${scenario}@${scenario === 'acao-3d-limite' ? Math.min(rooms, 4) : rooms}-protocolo${version}`,
          protocol: version,
        })
  })
}

if (mode === 'diario') {
  // A escolha do diário pela medição: o caminho de antes (um objeto por lote no R2, relido antes do
  // banco) contra a cauda no banco, com o R2 local sem atraso e com 40 ms por operação (a ida e
  // volta típica ao R2 de fora da Cloudflare).
  for (const config of [
    { journal: 'r2-por-lote', r2DelayMs: 0 },
    { journal: 'r2-por-lote', r2DelayMs: 40 },
    { journal: 'cauda-no-banco', r2DelayMs: 40 },
  ]) {
    const stackRun = await LoadStack.create()
    try {
      for (const name of ['a', 'b']) {
        const node = await stackRun.startNode(name, { env: { LOAD_JOURNAL_MODE: config.journal } })
        await stackRun.faults(name, { r2DelayMs: config.r2DelayMs })
        await stackRun.startGateway(name, node)
      }
      await stage(
        stackRun,
        {
          ...scenarioSpec('coop-2d', 10),
          name: `diario-${config.journal}-r2+${config.r2DelayMs}ms`,
          durationSeconds: 120,
        },
        config,
      )
    } finally {
      await stackRun.dispose()
    }
  }
}

if (mode === 'rollback') {
  const n1 = argument('n1')
  if (!n1) throw new Error('--n1 <árvore da origin/staging com dependências> é obrigatório')
  const stack = await LoadStack.create()
  try {
    const dir = await mkdtemp(join(tmpdir(), 'mp-rollback-'))
    for (const result of await runRollback(stack, resolve(n1), dir, outDir)) outcomes.push(result)
  } finally {
    await stack.dispose()
  }
}

// O custo do diário por sala-hora com as tarifas conferidas (o mesmo modelo da MP-54).
const journalCost = (extra: StageExtra) =>
  costOf({
    cpuSeconds: 0,
    memoryGbSeconds: 0,
    egressBytes: 0,
    journalBytes: 0,
    journalWrites: extra.r2PutsPerRoomHour,
    logBytes: 0,
  }).totalBrl

const document = {
  formatVersion: 1,
  mode,
  measuredAt: new Date().toISOString(),
  sha: process.env.GITHUB_SHA ?? null,
  run: process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : null,
  provider: process.env.GITHUB_ACTIONS ? 'GitHub Actions (runner hospedado)' : 'local',
  machine: {
    cpu: cpus()[0]?.model ?? null,
    cores: cpus().length,
    memoryBytes: totalmem(),
    bun: Bun.version,
  },
  kernelHash: kernel.hash,
  tariffs: { checked: COST_TARIFFS.checkedOn, usdBrl: COST_TARIFFS.usdBrl.value },
  certification,
  stages: outcomes.map((outcome) => ({
    ...outcome,
    journalCostBrlPerRoomHour: journalCost(outcome.extra),
  })),
}
await writeFile(join(outDir, `${mode}.json`), `${JSON.stringify(document, null, 1)}\n`)

const rows = outcomes.map((outcome) => {
  const metrics = outcome.evaluation.stages[0]!
  const { extra } = outcome
  return `| ${outcome.report.name} | ${outcome.evaluation.passed ? 'sim' : 'não'} | ${extra.protocol ?? 2} | ${extra.stateMessages ? `${extra.stateMessages.full}/${extra.stateMessages.delta}/${extra.stateMessages.discarded}` : '—'} | ${extra.roomsStarted}/${outcome.report.rooms} | ${fmt(outcome.report.achievedHz)} | ${fmt(metrics.kernelWorkP95Ms['2d'])} / ${fmt(metrics.kernelWorkP95Ms['3d'])} | ${fmt(metrics.eventLoopP99Ms)} | ${fmt(metrics.admissionP95Ms, 0)} | ${fmt(metrics.ackP50Ms, 0)} / ${fmt(metrics.ackP95Ms, 0)} / ${fmt(metrics.ackP99Ms, 0)} | ${[0.5, 0.95, 0.99].map((q) => fmt(histogramQuantile(outcome.report.snapshotGaps, q), 0)).join(' / ')} | ${fmt(extra.outputBytesPerRoomSecond / 1024)} | ${fmt(extra.r2PutsPerRoomHour, 0)} | ${fmt(extra.tailRowsPerRoomHour, 0)} | ${fmt(extra.walBytesPerRoomHour / 1e6)} | ${fmt(extra.serviceCpuMsPerTick, 2)} | ${fmt(extra.peakRssBytes / 1e6, 0)} | ${outcome.evaluation.failures.map((failure) => `${failure.budget}: ${failure.value}`).join('; ') || '—'} |`
})
const chaosRows = outcomes.flatMap((outcome) =>
  (outcome.report.chaos ?? []).map(
    (chaos) =>
      `| ${chaos.kind} | ${chaos.recoveryMs === null ? 'não voltou' : `${chaos.recoveryMs} ms`} | ${chaos.closedClearly ? 'sim' : 'não'} | ${chaos.lostConfirmedCommands} | ${chaos.doubleOwned} | ${chaos.speculativeRollbackMs === null ? '—' : Math.round(chaos.speculativeRollbackMs)} | ${chaos.unaffectedMaxGapMs === null ? '—' : Math.round(chaos.unaffectedMaxGapMs)} | ${chaos.notes ?? ''} |`,
  ),
)
const summary = [
  `### Multiplayer: ${mode} (MP-58)`,
  '',
  `Máquina: ${document.machine.cpu} (${document.machine.cores} vCPU), Bun ${Bun.version}, kernel \`${kernel.hash.slice(0, 12)}\`.`,
  certification ? `\nCertificação: \`${JSON.stringify(certification)}\`\n` : '',
  '| Etapa | Passou | Protocolo | Retratos / deltas / descartados | Salas | Hz | CPU/tick p95 2D / 3D (ms) | Laço p99 (ms) | Admissão p95 (ms) | ACK p50 / p95 / p99 (ms) | Entre estados p50 / p95 / p99 (ms) | Saída KiB/s por sala | R2 gravações por sala-h | Cauda no banco (linhas por sala-h) | WAL MB por sala-h | CPU do serviço ms/tick | RSS pico MB | Orçamentos que falharam |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows,
  ...(chaosRows.length
    ? [
        '',
        '| Falha | Volta | Fim claro | Ações confirmadas perdidas | Dono duplo | Rollback especulativo (ms) | Maior buraco fora da falha (ms) | Notas |',
        '| --- | --- | --- | --- | --- | --- | --- | --- |',
        ...chaosRows,
      ]
    : []),
  '',
].join('\n')
await writeFile(join(outDir, `${mode}.md`), summary)
console.log(summary)
if (process.env.GITHUB_STEP_SUMMARY)
  await writeFile(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`, { flag: 'a' })

// A carga acha o limite (orçamento estourado no nível alto é resultado, não erro); o caos, o soak
// e o rollback precisam passar inteiros.
if (
  mode !== 'carga' &&
  mode !== 'diario' &&
  mode !== 'deltas' &&
  outcomes.some((outcome) => !outcome.evaluation.passed)
)
  process.exit(1)
if (!outcomes.length) process.exit(1)
