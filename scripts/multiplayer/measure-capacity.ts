/**
 * MP-54: mede o que UMA sala online custa por hora (CPU, memória, saída às telas e diário), com o
 * kernel versionado em processos do pool de verdade, quatro pessoas por sala mexendo a cada tick e
 * uma ação a cada dois segundos por pessoa. É o estimador medido do custo; NÃO é a certificação de
 * carga (rampas, soak e caos são a MP-58).
 *
 * Só roda no Linux do CI (lê o consumo dos processos em `/proc`):
 *   bun --no-env-file scripts/multiplayer/measure-capacity.ts --out .cache/multiplayer-capacity/medicao.json
 *
 * O JSON bruto sai como artefato do CI e é copiado para `docs/operacao/multiplayer/` com o SHA e o
 * run de onde veio; `scripts/multiplayer/cost-report.ts` transforma em custo.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { cpus, totalmem } from 'node:os'
import { dirname, resolve } from 'node:path'
import {
  canonicalRulesBytes,
  type KernelSeed,
  MULTIPLAYER_LIMITS_V1 as limits,
  type PlayerSlot,
  validateRules,
} from '../../packages/core/src/multiplayer'
import { RoomAuthority } from '../../packages/multiplayer/src/application/rooms/room-authority'
import {
  CHECKPOINT_EVERY_MS,
  DELIVERY_EVERY_TICKS,
  JOURNAL_FLUSH_MS,
} from '../../packages/multiplayer/src/infrastructure/colyseus/authoritative-room'
import { loadCommittedKernel } from '../../packages/multiplayer/src/infrastructure/simulation/committed-kernel'
import { KernelProcessPool } from '../../packages/multiplayer/src/infrastructure/simulation/process-pool'
import race2d from '../../packages/multiplayer-sim/tests/fixtures/2d-race.json'
import race3d from '../../packages/multiplayer-sim/tests/fixtures/3d-race.json'
import { readQualifiedKernel } from './qualified-kernel'

const ROOMS = 8
const PLAYERS: PlayerSlot[] = [1, 2, 3, 4]
const WARMUP_SECONDS = 5
const DURATION_SECONDS = Number(process.env.MP_CAPACITY_SECONDS ?? 45)
const TICK_MS = 1000 / limits.authoritativeHz
const CLOCK_TICKS = 100

if (process.platform !== 'linux')
  throw new Error('A medição lê /proc: rode no Linux do CI (job ci-multiplayer).')
if (!(DURATION_SECONDS >= 10 && DURATION_SECONDS <= 600))
  throw new Error('MP_CAPACITY_SECONDS entre 10 e 600.')

const outArg = process.argv.indexOf('--out')
const out = resolve(
  outArg > 0 && process.argv[outArg + 1]
    ? (process.argv[outArg + 1] as string)
    : '.cache/multiplayer-capacity/medicao.json',
)

/** `null` quando o processo já não existe (o pool o matou ou ele saiu). */
async function procCpuSeconds(pid: number): Promise<number | null> {
  const stat = await readFile(`/proc/${pid}/stat`, 'utf8').catch(() => null)
  if (stat === null) return null
  // Os campos depois do nome do comando (que pode ter espaço): utime é o 14º, stime o 15º.
  const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
  return (Number(fields[11]) + Number(fields[12])) / CLOCK_TICKS
}

async function procRssBytes(pid: number): Promise<number | null> {
  const status = await readFile(`/proc/${pid}/status`, 'utf8').catch(() => null)
  if (status === null) return null
  const line = status.split('\n').find((row) => row.startsWith('VmRSS:'))
  return Number(line?.replace(/\D+/g, '') ?? 0) * 1024
}

const percentile = (values: number[], q: number) => {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  return (
    Math.round(
      (sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)] ?? 0) * 1000,
    ) / 1000
  )
}

function rulesHash(rules: unknown) {
  const parsed = validateRules(rules)
  if (!parsed.ok) throw new Error('Regras da medição inválidas.')
  return new Bun.CryptoHasher('sha256').update(canonicalRulesBytes(parsed.value)).digest('hex')
}

const encoder = new TextEncoder()
const bytesOf = (value: unknown) => encoder.encode(JSON.stringify(value)).length

interface Scenario {
  name: string
  rules: unknown
  move: (tick: number, slot: number) => number[]
}

const SCENARIOS: Scenario[] = [
  {
    name: 'coop-2d',
    rules: race2d,
    move: (tick, slot) => [Math.sin((tick + slot * 7) / 15), Math.cos((tick + slot * 11) / 17)],
  },
  {
    name: 'acao-3d',
    rules: race3d,
    move: (tick, slot) => [
      Math.sin((tick + slot * 7) / 15),
      Math.cos((tick + slot * 11) / 17),
      (tick + slot) % 45 === 0 ? 1 : 0,
    ],
  },
]

async function measure(scenario: Scenario, kernel: { path: string; hash: string }) {
  // Os eventos do pool (processo perdido, passo acima do orçamento) entram no relatório: uma
  // queda do processo sob a carga da medição é achado, não ruído a esconder.
  const events: Record<string, number> = {}
  const pool = new KernelProcessPool({
    kernelPath: kernel.path,
    kernelHash: kernel.hash,
    onEvent: (event) => {
      const name = event.type === 'process-lost' ? `process-lost:${event.reason}` : event.type
      events[name] = (events[name] ?? 0) + 1
    },
  })
  const seed: KernelSeed = { public: [1, 2, 3, 4], private: [5, 6, 7, 8, 9, 10, 11, 12] }
  const serviceCpu0 = process.cpuUsage()
  const serviceRss0 = process.memoryUsage().rss
  const hash = rulesHash(scenario.rules)
  const rooms: RoomAuthority[] = []
  for (let n = 0; n < ROOMS; n++) {
    const room = new RoomAuthority({
      rules: scenario.rules,
      rulesHash: hash,
      kernelHash: kernel.hash,
      simulationId: crypto.randomUUID(),
      minimumPlayers: 2,
      processGeneration: 1,
      kernels: pool.forRoom({ roomId: crypto.randomUUID(), generation: 1 }),
      seed: () => seed,
    })
    for (const slot of PLAYERS) room.join(slot)
    await room.start()
    rooms.push(room)
  }
  const totals = {
    egressBytes: 0,
    journalBytes: 0,
    checkpointBytes: 0,
    irreversibleTicks: 0,
    checkpoints: 0,
    ticks: 0,
    refusedSteps: 0,
    refusedInputs: 0,
  }
  const stepMs: number[] = []
  // MP-58: o passo dentro do kernel (a CPU por tick da sala), sem a ida e volta ao processo.
  const workMs: number[] = []
  const cpuMs: number[] = []
  let recording = false
  let stopAt = 0
  const perRoomTicks: number[] = rooms.map(() => 0)
  const perRoomCheckpoints: number[] = rooms.map(() => 0)
  const roomLoop = async (room: RoomAuthority, index: number) => {
    let next = performance.now()
    let lastCheckpoint = performance.now()
    while (performance.now() < stopAt) {
      const tick = room.tick + 1
      for (const slot of PLAYERS) {
        const epoch = room.seatEpoch(slot)
        if (epoch === null) continue
        try {
          room.receiveInput(slot, epoch, {
            seq: tick,
            tick,
            action: 'move',
            values: scenario.move(tick, slot + index),
          })
          // Uma ação por pessoa a cada dois segundos (vai ao diário antes do ACK).
          if ((tick + slot * 15) % (limits.authoritativeHz * 2) === 0)
            room.receiveCommand(slot, epoch, {
              operationId: crypto.randomUUID(),
              expectedRevision: 0,
              action: 'fire',
              entityId: null,
              values: [],
              viewTick: tick,
            })
        } catch {
          // A sala recusou a entrada (fila cheia, fora de fase): conta à parte no relatório.
          if (recording) totals.refusedInputs++
        }
      }
      const startedAt = performance.now()
      let report: Awaited<ReturnType<RoomAuthority['step']>>
      try {
        report = await room.step()
      } catch {
        if (recording) totals.refusedSteps++
        report = null
      }
      const elapsed = performance.now() - startedAt
      if (recording && report) {
        stepMs.push(elapsed)
        if (report.kernelWorkMs !== undefined) workMs.push(report.kernelWorkMs)
        if (report.kernelCpuMs !== undefined) cpuMs.push(report.kernelCpuMs)
        totals.ticks++
        perRoomTicks[index] = (perRoomTicks[index] ?? 0) + 1
        if (report.irreversible) totals.irreversibleTicks++
        if (report.journal) totals.journalBytes += bytesOf(report.journal)
        for (const delivery of report.deliveries)
          if (delivery.urgent || report.tick % DELIVERY_EVERY_TICKS === 0)
            totals.egressBytes += bytesOf(delivery.snapshot)
      }
      if (performance.now() - lastCheckpoint >= CHECKPOINT_EVERY_MS) {
        lastCheckpoint = performance.now()
        const captured = await room.capture().catch(() => null)
        if (recording && captured) {
          totals.checkpoints++
          perRoomCheckpoints[index] = (perRoomCheckpoints[index] ?? 0) + 1
          totals.checkpointBytes += bytesOf(captured.snapshot) + (captured.kernel?.byteLength ?? 0)
        }
      }
      next += TICK_MS
      const wait = next - performance.now()
      if (wait > 0) await Bun.sleep(wait)
      else next = performance.now()
    }
  }
  // Aquecimento (o JIT e o alocador assentam) e depois a janela medida.
  stopAt = performance.now() + WARMUP_SECONDS * 1000
  await Promise.all(rooms.map(roomLoop))
  const pids = pool.stats().pids
  // MP-58: como as salas ficaram nos processos (espalhadas, não oito na fila de um só).
  const placement = [...pool.stats().roomsPerProcess]
  const sum = (values: (number | null)[]) =>
    values.some((value) => value === null)
      ? null
      : values.reduce<number>((total, value) => total + (value ?? 0), 0)
  const kernelCpu0 = sum(await Promise.all(pids.map(procCpuSeconds)))
  const serviceCpuMid = process.cpuUsage()
  recording = true
  const startedAt = performance.now()
  stopAt = startedAt + DURATION_SECONDS * 1000
  await Promise.all(rooms.map(roomLoop))
  const seconds = (performance.now() - startedAt) / 1000
  const kernelCpu = sum(await Promise.all(pids.map(procCpuSeconds)))
  const serviceCpu = process.cpuUsage(serviceCpuMid)
  const kernelRss = sum(await Promise.all(pids.map(procRssBytes)))
  const serviceRssDelta = Math.max(0, process.memoryUsage().rss - serviceRss0)
  const failures: Record<string, number> = {}
  for (const room of rooms) {
    const failure = room.failure ?? (room.status === 'running' ? null : room.status)
    if (failure) failures[failure] = (failures[failure] ?? 0) + 1
  }
  for (const room of rooms) await room.dispose().catch(() => undefined)
  // Os eventos ANTES do descarte: matar os processos no fim também gera `process-lost`.
  const runEvents = { ...events }
  const finalStatuses = rooms.map((room) => room.status)
  await pool.dispose()
  // O tempo de sala que de fato rodou (ticks / 30 por segundo): uma sala que acabou no meio não
  // dilui o custo por hora das outras.
  const roomHours = totals.ticks / limits.authoritativeHz / 3600
  // Completa: nenhuma sala caiu e o consumo de todos os processos do pool foi lido até o fim. Sem
  // isso, o cenário fica no relatório (com as quedas) mas não entra no custo por sala.
  const complete =
    kernelCpu0 !== null &&
    kernelCpu !== null &&
    kernelRss !== null &&
    Object.keys(failures).length === 0 &&
    !Object.keys(runEvents).some((name) => name.startsWith('process-lost')) &&
    roomHours > 0
  const kernelCpuSeconds = kernelCpu !== null && kernelCpu0 !== null ? kernelCpu - kernelCpu0 : 0
  const cpuSeconds = kernelCpuSeconds + (serviceCpu.user + serviceCpu.system) / 1e6
  const memoryPerRoom = ((kernelRss ?? 0) + serviceRssDelta) / ROOMS
  const runningSeconds = totals.ticks / limits.authoritativeHz
  // MP-58: o diário (um lote por segundo de movimento e um por tick com efeito) vai ao banco, na
  // transação da posse; o armazenamento privado (R2) recebe só os checkpoints.
  const journalTailRows = (runningSeconds * 1000) / JOURNAL_FLUSH_MS + totals.irreversibleTicks
  const journalWrites = totals.checkpoints
  return {
    name: scenario.name,
    rooms: ROOMS,
    playersPerRoom: PLAYERS.length,
    seconds: Math.round(seconds * 10) / 10,
    ticks: totals.ticks,
    roomsPerProcess: placement,
    refusedSteps: totals.refusedSteps,
    refusedInputs: totals.refusedInputs,
    complete,
    roomFailures: failures,
    poolEvents: runEvents,
    /** Ticks por segundo de cada sala na janela medida (a meta é 30). */
    achievedHz: Math.round((totals.ticks / ROOMS / seconds) * 100) / 100,
    perRoomTicks,
    perRoomCheckpoints,
    finalStatuses,
    kernelCpuMs: {
      p50: percentile(cpuMs, 0.5),
      p95: percentile(cpuMs, 0.95),
      p99: percentile(cpuMs, 0.99),
    },
    kernelWorkMs: {
      p50: percentile(workMs, 0.5),
      p95: percentile(workMs, 0.95),
      p99: percentile(workMs, 0.99),
    },
    stepMs: {
      p50: percentile(stepMs, 0.5),
      p95: percentile(stepMs, 0.95),
      p99: percentile(stepMs, 0.99),
      max: percentile(stepMs, 1),
    },
    raw: {
      kernelProcesses: pids.length,
      kernelCpuSeconds: Math.round(kernelCpuSeconds * 1000) / 1000,
      serviceCpuSeconds: Math.round(((serviceCpu.user + serviceCpu.system) / 1e6) * 1000) / 1000,
      serviceCpuSecondsWarmup:
        Math.round(
          ((serviceCpuMid.user - serviceCpu0.user + serviceCpuMid.system - serviceCpu0.system) /
            1e6) *
            1000,
        ) / 1000,
      kernelRssBytes: kernelRss,
      serviceRssDeltaBytes: serviceRssDelta,
      egressBytes: totals.egressBytes,
      journalFrameBytes: totals.journalBytes,
      checkpointBytes: totals.checkpointBytes,
      checkpoints: totals.checkpoints,
      irreversibleTicks: totals.irreversibleTicks,
    },
    perRoomHour: complete
      ? {
          cpuSeconds: cpuSeconds / roomHours,
          memoryGbSeconds: (memoryPerRoom / 1e9) * 3600,
          egressBytes: totals.egressBytes / roomHours,
          journalBytes: (totals.journalBytes + totals.checkpointBytes) / roomHours,
          journalWrites: journalWrites / roomHours,
          journalTailRows: journalTailRows / roomHours,
        }
      : null,
  }
}

if (process.env.MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL === '1') await readQualifiedKernel()
const kernel = await loadCommittedKernel()
const scenarios: Awaited<ReturnType<typeof measure>>[] = []
for (const scenario of SCENARIOS) scenarios.push(await measure(scenario, kernel))
// O estimador usa o pior cenário em cada grandeza (o custo de uma sala qualquer fica coberto).
const keys = [
  'cpuSeconds',
  'memoryGbSeconds',
  'egressBytes',
  'journalBytes',
  'journalWrites',
] as const
const measured = scenarios.flatMap((item) => (item.perRoomHour ? [item.perRoomHour] : []))
const unit = measured.length
  ? (Object.fromEntries(
      keys.map((key) => [key, Math.max(...measured.map((item) => item[key]))]),
    ) as Record<(typeof keys)[number], number>)
  : null
const report = {
  formatVersion: 1,
  measuredAt: new Date().toISOString(),
  sha: process.env.GITHUB_SHA ?? null,
  run: process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : null,
  machine: {
    platform: process.platform,
    cpu: cpus()[0]?.model ?? null,
    cores: cpus().length,
    memoryBytes: totalmem(),
    bun: Bun.version,
  },
  kernelHash: kernel.hash,
  settings: {
    roomsPerScenario: ROOMS,
    playersPerRoom: PLAYERS.length,
    hz: limits.authoritativeHz,
    deliveryEveryTicks: DELIVERY_EVERY_TICKS,
    warmupSeconds: WARMUP_SECONDS,
    durationSeconds: DURATION_SECONDS,
  },
  scenarios,
  unit,
}
await mkdir(dirname(out), { recursive: true })
await writeFile(out, `${JSON.stringify(report, null, 2)}\n`)
const summary = [
  '### Multiplayer: medição de capacidade e custo (MP-54)',
  '',
  '| Cenário | Completo | Ticks | Hz por sala | Salas por processo | CPU do kernel p95 (ms) | Passo p95 (ms) | Passo p99 (ms) | CPU s / sala-hora | GB-s / sala-hora | Saída MB / sala-hora | Quedas e eventos do pool |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...scenarios.map(
    (item) =>
      `| ${item.name} | ${item.complete ? 'sim' : 'não'} | ${item.ticks} | ${item.achievedHz} | ${item.roomsPerProcess.join('/')} | ${item.kernelCpuMs.p95} | ${item.stepMs.p95} | ${item.stepMs.p99} | ${item.perRoomHour?.cpuSeconds.toFixed(1) ?? 'sem dado'} | ${item.perRoomHour?.memoryGbSeconds.toFixed(1) ?? 'sem dado'} | ${item.perRoomHour ? (item.perRoomHour.egressBytes / 1e6).toFixed(1) : 'sem dado'} | ${JSON.stringify({ ...item.roomFailures, ...item.poolEvents })} |`,
  ),
  '',
].join('\n')
console.log(summary)
console.log(`Medição em ${out}`)
if (process.env.GITHUB_STEP_SUMMARY)
  await writeFile(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`, { flag: 'a' })
// Nenhum cenário completo: o JSON já foi gravado (com as quedas e os eventos), e a medição falha.
if (!unit)
  throw new Error(
    `Nenhum cenário completo: ${JSON.stringify(scenarios.map((item) => ({ name: item.name, roomFailures: item.roomFailures, poolEvents: item.poolEvents })))}`,
  )
// O cenário completo precisa ter andado em todas as salas (ao menos um tick por segundo cada): o
// ritmo alcançado abaixo de 30 Hz é resultado da medição (fila do processo, CPU do runner) e vai
// no relatório; sala parada é medição quebrada.
for (const item of scenarios)
  if (item.complete && item.perRoomTicks.some((ticks) => ticks < item.seconds))
    throw new Error(
      `O cenário ${item.name} tem sala parada (ticks por sala: ${item.perRoomTicks.join(', ')}): a medição não vale.`,
    )
