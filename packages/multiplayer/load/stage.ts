/**
 * MP-58: uma etapa da carga. Sobe os processos de jogadores, espera todas as salas andarem, aquece,
 * mede a janela (histogramas do serviço, memória e CPU dos nós, banco, armazenamento) enquanto o
 * caos da etapa age, e no fim confere os invariantes no banco: nenhuma ação com ACK fora do diário,
 * nenhum slot duplo, nenhuma cota passada e nenhuma sala aberta em dois nós.
 */
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chunks } from '../src/infrastructure/simulation/ipc-protocol'
import type { WorkerConfig, WorkerResult } from './clients'
import {
  type ChaosResult,
  type HistogramSnapshot,
  type MemorySample,
  mergeHistograms,
  type Sample,
  type StageReport,
} from './report'
import { mixOf, type ScenarioName } from './scenarios'
import {
  counterValue,
  histogramDelta,
  type LoadStack,
  type NodeCounters,
  parseHistogram,
} from './stack'

const CLIENT_SCRIPT = resolve(import.meta.dir, 'clients.ts')

/** Uma falha agendada dentro da janela medida. */
export interface ChaosPlan {
  kind: string
  faultAt: number
  /** Quando a falha foi desfeita (ou o fim da janela). */
  endAt: number
  /** As salas que a falha atinge (as dos nós atingidos), ou nenhuma. */
  affected: string[]
  notes?: string
  /** Conferência própria do caso (bilhete repetido, Redis, ...), com a prova. */
  check?: () => Promise<{ ok: boolean; notes: string; recoveryMs?: number | null }>
}

export interface ChaosContext {
  stack: LoadStack
  /** As salas abertas em cada nó agora (o registro de cada nó). */
  roomsByNode(): Promise<Map<string, string[]>>
  sleep(ms: number): Promise<void>
}

export interface StageSpec {
  name: string
  scenario: ScenarioName | 'mix'
  rooms: number
  durationSeconds: number
  warmupSeconds: number
  workers: number
  concurrency: number
  soak?: boolean
  memoryEverySeconds?: number
  /**
   * Diagnóstico do soak: a cada tantos segundos, o heap de cada nó depois de um coletor completo
   * (o que sobra vivo, por tipo de objeto). O coletor forçado mexe na latência: só no diagnóstico.
   */
  heapEverySeconds?: number
  /** Salas por borda (o rollback abre cada sala num nó escolhido). */
  gatewayOf?: (index: number) => number
  /** Qual publicação cada sala usa (o rollback: a única que o nó N-1 conhece). */
  publicationOf?: (index: number) => number
  chaos?: (context: ChaosContext) => Promise<ChaosPlan[]>
  /** MP-58: o protocolo dos jogadores (2: deltas, o padrão; 1: o retrato inteiro, como antes). */
  protocol?: 1 | 2
}

export interface StageExtra {
  ticksPerRoomSecond: number
  serviceCpuMsPerTick: number | null
  r2PutsPerRoomHour: number
  r2GetsPerRoomHour: number
  tailRowsPerRoomHour: number
  walBytesPerRoomHour: number
  outputBytesPerRoomSecond: number
  peakRssBytes: number
  clientCpuSeconds: number
  /** MP-58: o protocolo dos jogadores e as mensagens de estado que eles receberam. */
  protocol: 1 | 2
  stateMessages: { full: number; delta: number; discarded: number }
  roomsStarted: number
  roomsFailed: number
  ackServerP95Ms: number | null
  poolRoomsPerProcess: number[][]
  /** O p95 do tempo de parede do passo no kernel (a CPU por tick é o orçamento). */
  kernelWallP95Ms: Partial<Record<'2d' | '3d', number | null>>
  /** O diagnóstico de memória (`heapEverySeconds`): por nó, ao longo da etapa. */
  heap?: { atSeconds: number; node: string; stats: unknown }[]
}

const DIMENSION_OF: Record<ScenarioName, '2d' | '3d'> = {
  'coop-2d': '2d',
  'turnos-privados': '2d',
  'acao-3d-limite': '3d',
}

async function lines(stream: ReadableStream<Uint8Array>, onLine: (line: string) => void) {
  const decoder = new TextDecoder()
  let buffer = ''
  for await (const chunk of chunks(stream)) {
    buffer += decoder.decode(chunk)
    const parts = buffer.split('\n')
    buffer = parts.pop() ?? ''
    for (const part of parts) if (part.trim()) onLine(part)
  }
}

async function scrape(stack: LoadStack) {
  const texts = new Map<string, string>()
  for (const name of stack.nodes.keys()) {
    const text = await stack.metrics(name)
    if (text) texts.set(name, text)
  }
  const counters = new Map<string, NodeCounters>()
  for (const name of stack.nodes.keys()) {
    const value = await stack.counters(name)
    if (value) counters.set(name, value)
  }
  return {
    texts,
    counters,
    usage: await stack.usage(),
    wal: await stack.walBytes(),
    tail: await stack.tailInserts(),
    at: performance.now(),
  }
}

const delta = (
  after: Map<string, string>,
  before: Map<string, string>,
  read: (text: string) => HistogramSnapshot | null,
) =>
  [...after].flatMap(([name, text]) => {
    const value = histogramDelta(read(text), before.has(name) ? read(before.get(name)!) : null)
    return value?.count ? [value] : []
  })

export async function runStage(
  stack: LoadStack,
  spec: StageSpec,
  outDir: string,
): Promise<{ report: StageReport; extra: StageExtra; workers: WorkerResult[] }> {
  const scenarios =
    spec.scenario === 'mix' ? mixOf(spec.rooms) : Array(spec.rooms).fill(spec.scenario)
  const gateways = [...stack.gateways.values()].map((gateway) => gateway.url)
  const configs: WorkerConfig[] = Array.from({ length: spec.workers }, (_, worker) => ({
    worker,
    gateways,
    publications: {
      'coop-2d': stack.publications['coop-2d'].map((item) => item.publicationId),
      'turnos-privados': stack.publications['turnos-privados'].map((item) => item.publicationId),
      'acao-3d-limite': stack.publications['acao-3d-limite'].map((item) => item.publicationId),
    },
    rooms: [],
    outFile: resolve(outDir, `${spec.name.replace(/[^a-z0-9@-]/gi, '_')}-w${worker}.json`),
    concurrency: spec.concurrency,
    protocol: spec.protocol ?? 2,
  }))
  for (const [index, scenario] of scenarios.entries())
    configs[index % spec.workers]!.rooms.push({
      scenario,
      index: spec.publicationOf ? spec.publicationOf(index) : index,
      ...(spec.gatewayOf ? { gateway: spec.gatewayOf(index) } : {}),
    })
  const ready = new Set<number>()
  const done = new Set<number>()
  const children = configs
    .filter((config) => config.rooms.length)
    .map((config) => {
      const child = Bun.spawn([process.execPath, '--no-env-file', CLIENT_SCRIPT], {
        cwd: resolve(import.meta.dir, '..'),
        env: { LOAD_WORKER_CONFIG: JSON.stringify(config), PATH: process.env.PATH ?? '' },
        stdin: 'pipe',
        stdout: 'pipe',
        stderr: 'inherit',
      })
      void lines(child.stdout as ReadableStream<Uint8Array>, (line) => {
        const message = JSON.parse(line) as { event: string }
        if (message.event === 'ready') ready.add(config.worker)
        if (message.event === 'done') done.add(config.worker)
      })
      return { config, child }
    })
  const tell = (command: string) => {
    for (const { child } of children) {
      const stdin = child.stdin as import('bun').FileSink
      stdin.write(`${command}\n`)
      stdin.flush()
    }
  }
  const rampDeadline = performance.now() + (120 + spec.rooms * 3) * 1000
  while (ready.size < children.length) {
    if (performance.now() > rampDeadline) throw new Error(`${spec.name}: a rampa não terminou`)
    if (children.some(({ child }) => child.exitCode !== null))
      throw new Error(`${spec.name}: um processo de jogadores saiu antes de ficar pronto`)
    await Bun.sleep(500)
  }
  await Bun.sleep(spec.warmupSeconds * 1000)
  tell('measure')
  const before = await scrape(stack)
  const sampleOf = (atSeconds: number, usage: typeof before.usage): MemorySample => ({
    atSeconds,
    bytes: usage.rssBytes,
    serviceBytes: usage.serviceRssBytes,
    childBytes: usage.childRssBytes,
  })
  const memory: MemorySample[] = [sampleOf(0, before.usage)]
  let peakRss = before.usage.rssBytes
  // Sala aberta em dois nós em duas leituras seguidas (uma só pode ser a passagem da drenagem).
  const doubleOwned = new Set<string>()
  let previousDouble = new Set<string>()
  const roomsByNode = async () => {
    const result = new Map<string, string[]>()
    for (const name of stack.nodes.keys()) result.set(name, (await stack.status(name))?.rooms ?? [])
    return result
  }
  const context: ChaosContext = { stack, roomsByNode, sleep: (ms) => Bun.sleep(ms) }
  const chaos = spec.chaos ? spec.chaos(context) : Promise.resolve([])
  const endAt = performance.now() + spec.durationSeconds * 1000
  const memoryEvery = (spec.memoryEverySeconds ?? 5) * 1000
  let nextMemory = performance.now() + memoryEvery
  const heapEvery = (spec.heapEverySeconds ?? 0) * 1000
  const heap: NonNullable<StageExtra['heap']> = []
  const sampleHeap = async () => {
    for (const name of stack.nodes.keys())
      heap.push({
        atSeconds: (performance.now() - before.at) / 1000,
        node: name,
        stats: await stack.heap(name),
      })
  }
  if (heapEvery) await sampleHeap()
  let nextHeap = performance.now() + heapEvery
  while (performance.now() < endAt) {
    await Bun.sleep(2_000)
    const seen = new Map<string, number>()
    for (const rooms of (await roomsByNode()).values())
      for (const room of rooms) seen.set(room, (seen.get(room) ?? 0) + 1)
    const now = new Set([...seen].filter(([, count]) => count > 1).map(([room]) => room))
    for (const room of now) if (previousDouble.has(room)) doubleOwned.add(room)
    previousDouble = now
    if (performance.now() >= nextMemory) {
      nextMemory += memoryEvery
      const usage = await stack.usage()
      peakRss = Math.max(peakRss, usage.rssBytes)
      memory.push(sampleOf((performance.now() - before.at) / 1000, usage))
    }
    if (heapEvery && performance.now() >= nextHeap) {
      nextHeap += heapEvery
      await sampleHeap()
    }
  }
  const plans = await chaos
  const after = await scrape(stack)
  // As salas de cada nó no fim da janela (antes de os jogadores saírem e fecharem).
  const finalRooms = await roomsByNode()
  tell('stop')
  const stopDeadline = performance.now() + 180_000
  while (done.size < children.length && performance.now() < stopDeadline) await Bun.sleep(500)
  for (const { child } of children) if (child.exitCode === null) child.kill('SIGKILL')
  const workers: WorkerResult[] = []
  for (const { config } of children)
    workers.push(JSON.parse(await readFile(config.outFile, 'utf8')) as WorkerResult)
  const seconds = (after.at - before.at) / 1000
  // Nó que caiu e voltou recomeça a contar do zero: a diferença negativa é o valor novo inteiro.
  const grew = (now: number, then: number) => (now >= then ? now - then : now)

  const dimensions = [
    ...new Set(scenarios.map((scenario) => DIMENSION_OF[scenario as ScenarioName])),
  ]
  // A CPU por tick é a CPU do passo no processo do kernel (`mp_kernel_cpu_ms`); o tempo de parede
  // (`mp_kernel_work_ms`, que sobe com a máquina disputada) vai junto no relatório.
  const kernelWorkMs: StageReport['kernelWorkMs'] = {}
  const kernelWallP95Ms: Partial<Record<'2d' | '3d', number | null>> = {}
  for (const dimension of dimensions) {
    const merged = mergeHistograms(
      delta(after.texts, before.texts, (text) =>
        parseHistogram(text, 'mp_kernel_cpu_ms', { dimension }),
      ),
    )
    if (merged) kernelWorkMs[dimension] = merged
    const wall = mergeHistograms(
      delta(after.texts, before.texts, (text) =>
        parseHistogram(text, 'mp_kernel_work_ms', { dimension }),
      ),
    )
    kernelWallP95Ms[dimension] = wall ? histogramQuantileOrNull(wall, 0.95) : null
  }
  const eventLoopLagMs = delta(after.texts, before.texts, (text) =>
    parseHistogram(text, 'mp_event_loop_lag_ms'),
  )
  const ackServer = mergeHistograms(
    delta(after.texts, before.texts, (text) => parseHistogram(text, 'mp_ack_latency_ms')),
  )
  const ticks = [...after.texts].reduce((total, [name, text]) => {
    const now = parseHistogram(text, 'mp_tick_step_ms')?.count ?? 0
    const then = before.texts.has(name)
      ? (parseHistogram(before.texts.get(name)!, 'mp_tick_step_ms')?.count ?? 0)
      : 0
    return total + Math.max(0, now - then)
  }, 0)
  const roomsStarted = workers.reduce((total, worker) => total + worker.roomsStarted, 0)
  const roomSeconds = Math.max(1, roomsStarted * seconds)
  // Saída por sala: a média por nó (bytes do nó / salas dele / segundos), uma amostra por nó.
  const roomOutputBytesPerSecond = [...after.texts].map(([name, text]) => {
    const sent = grew(
      counterValue(text, 'mp_output_bytes_total', { kind: 'snapshot' }),
      before.texts.has(name)
        ? counterValue(before.texts.get(name)!, 'mp_output_bytes_total', { kind: 'snapshot' })
        : 0,
    )
    const rooms = Math.max(1, finalRooms.get(name)?.length ?? 1)
    return sent / rooms / seconds
  })
  const totalOutput = [...after.texts].reduce(
    (total, [name, text]) =>
      total +
      grew(
        counterValue(text, 'mp_output_bytes_total', { kind: 'snapshot' }),
        before.texts.has(name)
          ? counterValue(before.texts.get(name)!, 'mp_output_bytes_total', { kind: 'snapshot' })
          : 0,
      ),
    0,
  )
  const sumCounter = (key: 'r2Puts' | 'r2Gets') =>
    [...after.counters].reduce(
      (total, [name, value]) => total + grew(value[key], before.counters.get(name)?.[key] ?? 0),
      0,
    )
  const roomHours = roomSeconds / 3600
  const quotas = await stack.quotaViolations()
  const allRooms = workers.flatMap((worker) => worker.rooms)
  const lost = await stack.missingConfirmed(allRooms)
  const chaosResults: ChaosResult[] = []
  for (const plan of plans) chaosResults.push(await settleChaos(stack, plan, workers))
  const gaps = mergeHistograms(workers.map((worker) => worker.gaps))
  const report: StageReport = {
    name: spec.name,
    // Etapa com falha injetada: valem os invariantes e o resultado de cada falha; os orçamentos de
    // carga (CPU, laço, admissão) são da carga sem falha (um nó morto leva o histograma junto).
    ...(spec.chaos ? { kind: 'caos' as const } : {}),
    scenario: spec.scenario,
    dimensions,
    rooms: spec.rooms,
    playersPerRoom: 4,
    durationSeconds: Math.round(seconds),
    ...(spec.soak ? { soak: { warmupSeconds: Math.min(600, seconds / 10) } } : {}),
    admissionMs: workers.flatMap((worker) => worker.admissionMs),
    ackMs: workers.flatMap((worker) => worker.ackMs),
    snapshotGaps: gaps ?? { bounds: [], cumulative: [], count: 0 },
    roomOutputBytesPerSecond,
    kernelWorkMs,
    eventLoopLagMs,
    memory,
    invariants: {
      lostConfirmedCommands: lost,
      doubleOwnedRooms: doubleOwned.size,
      doubleSlots: quotas.doubleSlots,
      quotaViolations: quotas.quota,
    },
    achievedHz: Math.round((ticks / roomSeconds) * 100) / 100,
    ...(chaosResults.length ? { chaos: chaosResults } : {}),
  }
  const extra: StageExtra = {
    ticksPerRoomSecond: ticks / roomSeconds,
    serviceCpuMsPerTick: ticks
      ? ((after.usage.cpuSeconds - before.usage.cpuSeconds) * 1000) / ticks
      : null,
    r2PutsPerRoomHour: sumCounter('r2Puts') / roomHours,
    r2GetsPerRoomHour: sumCounter('r2Gets') / roomHours,
    tailRowsPerRoomHour: (after.tail - before.tail) / roomHours,
    walBytesPerRoomHour: (after.wal - before.wal) / roomHours,
    outputBytesPerRoomSecond: totalOutput / roomSeconds,
    peakRssBytes: peakRss,
    clientCpuSeconds: workers.reduce((total, worker) => total + worker.cpuSeconds, 0),
    protocol: spec.protocol ?? 2,
    stateMessages: workers.reduce(
      (total, worker) => ({
        full: total.full + (worker.states?.full ?? 0),
        delta: total.delta + (worker.states?.delta ?? 0),
        discarded: total.discarded + (worker.states?.discarded ?? 0),
      }),
      { full: 0, delta: 0, discarded: 0 },
    ),
    roomsStarted,
    roomsFailed: workers.reduce((total, worker) => total + worker.roomsFailed, 0),
    ackServerP95Ms: ackServer ? histogramQuantileOrNull(ackServer, 0.95) : null,
    poolRoomsPerProcess: [...after.counters.values()].map(
      (value) => value.pool?.roomsPerProcess ?? [],
    ),
    kernelWallP95Ms,
    ...(heap.length ? { heap } : {}),
  }
  // Espera as salas fecharem antes da etapa seguinte (cada etapa começa do zero).
  const closeDeadline = performance.now() + 90_000
  while (performance.now() < closeDeadline) {
    const open = [...(await roomsByNode()).values()].reduce(
      (total, rooms) => total + rooms.length,
      0,
    )
    if (!open) break
    await Bun.sleep(1_000)
  }
  return { report, extra, workers }
}

function histogramQuantileOrNull(histogram: HistogramSnapshot, q: number): number | null {
  const target = Math.max(1, Math.ceil(q * histogram.count))
  for (let index = 0; index < histogram.bounds.length; index++)
    if ((histogram.cumulative[index] ?? 0) >= target) return histogram.bounds[index] ?? null
  return null
}

/** Do plano da falha ao resultado: volta de cada sala atingida, motivo de quem fechou, perdas. */
async function settleChaos(
  stack: LoadStack,
  plan: ChaosPlan,
  workers: WorkerResult[],
): Promise<ChaosResult> {
  const rooms = workers.flatMap((worker) => worker.rooms)
  const affected = new Set(plan.affected)
  let worstBack = 0
  let worstConvergence: number | null = null
  const notBack: string[] = []
  for (const room of rooms.filter((item) => affected.has(item.roomId))) {
    const fenced = room.events.some(
      (event) => event.kind !== 'back' && event.at >= plan.faultAt - 1_000,
    )
    if (!fenced) continue
    const back = room.events.find((event) => event.kind === 'back' && event.at >= plan.faultAt)
    if (back) worstBack = Math.max(worstBack, back.at - plan.faultAt)
    else notBack.push(room.roomId)
    for (const event of room.events)
      if (event.kind === 'converged' && event.at >= plan.faultAt && event.afterMs !== undefined)
        worstConvergence = Math.max(worstConvergence ?? 0, event.afterMs)
  }
  const reasons = await stack.closeReasons(notBack)
  const closedClearly = notBack.every((roomId) => Boolean(reasons.get(roomId)))
  const unaffectedStalls = workers
    .flatMap((worker) => worker.stalls)
    .filter(
      (stall) =>
        !affected.has(stall.roomId) &&
        stall.to >= plan.faultAt &&
        stall.from <= plan.endAt + 10_000,
    )
  // O mesmo buraco ANTES da falha (a régua da máquina disputada, sem falha nenhuma).
  const baseline = workers
    .flatMap((worker) => worker.stalls)
    .filter((stall) => stall.to < plan.faultAt)
    .reduce((max, stall) => Math.max(max, stall.to - stall.from), 0)
  const checked = plan.check ? await plan.check() : null
  const recoveryMs =
    checked && checked.recoveryMs !== undefined
      ? checked.recoveryMs
      : notBack.length
        ? null
        : worstBack
  return {
    kind: plan.kind,
    recoveryMs,
    closedClearly: (checked ? checked.ok : true) && closedClearly,
    lostConfirmedCommands: await stack.missingConfirmed(
      rooms.filter((room) => affected.has(room.roomId) && !notBack.includes(room.roomId)),
    ),
    doubleOwned: 0,
    speculativeRollbackMs: worstConvergence,
    unaffectedMaxGapMs: unaffectedStalls.length
      ? Math.max(...unaffectedStalls.map((stall) => stall.to - stall.from))
      : 0,
    notes: [
      plan.notes,
      checked?.notes,
      notBack.length ? `fechadas: ${[...reasons.values()].join(', ')}` : '',
      `maior buraco antes da falha: ${Math.round(baseline)} ms`,
    ]
      .filter(Boolean)
      .join(' · '),
  }
}

export type { Sample }
