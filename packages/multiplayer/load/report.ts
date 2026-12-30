/**
 * MP-58: o avaliador do relatório de carga. Recebe as amostras BRUTAS de cada etapa (cada admissão,
 * cada ACK, cada intervalo entre estados) e os histogramas do serviço, calcula os percentis aqui e
 * compara com os orçamentos do plano. Erro e prazo vencido entram no denominador como o pior valor
 * possível: um jogador lento ou que caiu nunca some da conta (omitir a amostra ruim melhoraria o
 * percentil justamente quando o serviço está pior).
 */

/** Uma amostra de tempo: milissegundos, ou o pedido que falhou ou não respondeu no prazo. */
export type Sample = number | 'error' | 'timeout'

/** Um histograma do serviço (`mp_*_ms`): limites crescentes e a contagem acumulada até cada um. */
export interface HistogramSnapshot {
  bounds: number[]
  /** Contagem acumulada (como o Prometheus) por limite; o último valor vale para `+Inf`. */
  cumulative: number[]
  count: number
}

export interface MemorySample {
  /** Segundos desde o começo da etapa. */
  atSeconds: number
  /** Memória residente somada dos processos do serviço (nós e processos do kernel). */
  bytes: number
  /** A parte dos processos dos nós (o serviço), sem os processos que eles abriram. */
  serviceBytes?: number
  /** A parte dos processos que os nós abriram (o kernel). */
  childBytes?: number
}

export interface ChaosResult {
  kind: string
  /** Quanto a sala atingida levou para voltar a andar (ms), ou `null` se não voltou. */
  recoveryMs: number | null
  /** A sala que não voltou fechou com motivo claro (código e motivo no banco). */
  closedClearly: boolean
  /** Ações com ACK que não estão no diário depois da falha (tem de ser zero). */
  lostConfirmedCommands: number
  /** Sala aberta em dois nós, ou dois donos no banco (tem de ser zero). */
  doubleOwned: number
  /** Maior intervalo sem estado confirmado nas salas que a falha NÃO atingiu (ms). */
  /**
   * Rollback especulativo: depois que a pessoa volta à sala retomada, quanto leva até o primeiro
   * estado confirmado substituir o que a tela previu (ms; o pior jogador das salas atingidas).
   * `null`: nenhuma sala atingida voltou (nada a convergir).
   */
  speculativeRollbackMs: number | null
  /** Informativo: maior buraco sem estado nas salas que a falha não atingiu (ms). */
  unaffectedMaxGapMs: number | null
  notes?: string
}

export interface StageReport {
  name: string
  /**
   * `caos`: a etapa tem falha injetada. Valem os invariantes e o resultado de cada falha; os
   * orçamentos de carga (CPU por tick, laço, admissão, saída, memória) são conferidos na carga sem
   * falha (o nó derrubado leva os próprios histogramas junto).
   */
  kind?: 'carga' | 'caos'
  scenario: string
  /** O orçamento de CPU por tick depende da dimensão; o mix tem as duas. */
  dimensions: ('2d' | '3d')[]
  rooms: number
  playersPerRoom: number
  durationSeconds: number
  /** Etapa de longa duração: confere o crescimento da memória depois do aquecimento. */
  soak?: { warmupSeconds: number }
  admissionMs: Sample[]
  ackMs: Sample[]
  /**
   * Intervalo entre estados confirmados recebidos por jogador (ms), em baldes (milhões de amostras
   * por etapa). Informativo: o orçamento é o do rollback especulativo, conferido no caos.
   */
  snapshotGaps: HistogramSnapshot
  /** Bytes que cada sala mandou às telas por segundo (uma amostra por sala por janela). */
  roomOutputBytesPerSecond: number[]
  /** A CPU por tick (`mp_kernel_cpu_ms`): a CPU do passo de jogo no processo do kernel. */
  kernelWorkMs: Partial<Record<'2d' | '3d', HistogramSnapshot>>
  /** Um histograma por nó: o pior nó decide. */
  eventLoopLagMs: HistogramSnapshot[]
  memory: MemorySample[]
  invariants: {
    lostConfirmedCommands: number
    doubleOwnedRooms: number
    doubleSlots: number
    quotaViolations: number
  }
  /** Ritmo alcançado por sala (Hz), para o relatório; o orçamento é dos percentis. */
  achievedHz?: number
  chaos?: ChaosResult[]
}

export interface LoadReport {
  formatVersion: 1
  stages: StageReport[]
}

export const LOAD_BUDGETS = Object.freeze({
  kernelWorkP95Ms: Object.freeze({ '2d': 2, '3d': 5 }),
  eventLoopP99Ms: 20,
  admissionP95Ms: 2_000,
  /** Teto agregado de saída por sala (256 KiB/s); a rajada de 512 KiB é do balde, na sala. */
  roomOutputBytesPerSecond: 256 * 1024,
  roomOutputBurstBytes: 512 * 1024,
  /** Memória depois do aquecimento: o fim não passa do começo por mais que isto. */
  memoryGrowthRatio: 0.05,
  memoryGrowthFloorBytes: 32 * 1024 * 1024,
  recoveryMs: 60_000,
  /** Rollback especulativo: da volta à sala ao primeiro estado confirmado, no máximo isto. */
  speculativeRollbackMs: 5_000,
})

export interface BudgetFailure {
  stage: string
  budget: string
  value: number | string
  limit: number | string
}

export interface StageMetrics {
  name: string
  admissionP95Ms: number
  ackP50Ms: number
  ackP95Ms: number
  ackP99Ms: number
  snapshotGapP99Ms: number | null
  kernelWorkP95Ms: Partial<Record<'2d' | '3d', number | null>>
  eventLoopP99Ms: number | null
  maxRoomOutputBytesPerSecond: number
  memoryGrowthBytes: number | null
  memorySlopeBytesPerHour: number | null
  samples: { admission: number; ack: number; failedAdmissions: number; failedAcks: number }
}

export interface LoadEvaluation {
  passed: boolean
  failures: BudgetFailure[]
  stages: StageMetrics[]
}

const worst = (sample: Sample) => (typeof sample === 'number' ? sample : Number.POSITIVE_INFINITY)

/**
 * Percentil por posto (nearest-rank) das amostras brutas. Falha e prazo vencido contam como
 * infinito: entram no denominador e só pioram o resultado. Sem amostra nenhuma, o resultado é
 * infinito (etapa sem medição não passa por omissão).
 */
export function percentile(samples: readonly Sample[], q: number): number {
  if (!samples.length) return Number.POSITIVE_INFINITY
  const sorted = samples.map(worst).sort((a, b) => a - b)
  const rank = Math.min(sorted.length, Math.max(1, Math.ceil(q * sorted.length)))
  return sorted[rank - 1] ?? Number.POSITIVE_INFINITY
}

/**
 * Quantil de um histograma: o limite do primeiro balde que alcança a posição (o valor real é menor
 * ou igual; nunca otimista). Acima do último limite, infinito.
 */
export function histogramQuantile(histogram: HistogramSnapshot, q: number): number | null {
  if (!histogram.count) return null
  const target = Math.max(1, Math.ceil(q * histogram.count))
  for (let index = 0; index < histogram.bounds.length; index++)
    if ((histogram.cumulative[index] ?? 0) >= target) return histogram.bounds[index] ?? null
  return Number.POSITIVE_INFINITY
}

/** Soma histogramas de mesmos limites (os nós de uma etapa). */
export function mergeHistograms(items: readonly HistogramSnapshot[]): HistogramSnapshot | null {
  const first = items[0]
  if (!first) return null
  for (const item of items)
    if (item.bounds.join(',') !== first.bounds.join(','))
      throw new Error('Histogramas com limites diferentes não somam.')
  return {
    bounds: [...first.bounds],
    cumulative: first.bounds.map((_, index) =>
      items.reduce((total, item) => total + (item.cumulative[index] ?? 0), 0),
    ),
    count: items.reduce((total, item) => total + item.count, 0),
  }
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length ? (sorted[Math.floor((sorted.length - 1) / 2)] ?? 0) : 0
}

/**
 * Crescimento da memória depois do aquecimento: a mediana do último quinto contra a do primeiro
 * quinto (robusta ao vaivém do coletor), mais a inclinação por mínimos quadrados para o relatório.
 */
export function memoryGrowth(
  samples: readonly MemorySample[],
  warmupSeconds: number,
): { growthBytes: number; baseBytes: number; slopeBytesPerHour: number } | null {
  const after = samples.filter((sample) => sample.atSeconds >= warmupSeconds)
  if (after.length < 10) return null
  const fifth = Math.max(2, Math.floor(after.length / 5))
  const base = median(after.slice(0, fifth).map((sample) => sample.bytes))
  const end = median(after.slice(-fifth).map((sample) => sample.bytes))
  const n = after.length
  const meanX = after.reduce((total, sample) => total + sample.atSeconds, 0) / n
  const meanY = after.reduce((total, sample) => total + sample.bytes, 0) / n
  let num = 0
  let den = 0
  for (const sample of after) {
    num += (sample.atSeconds - meanX) * (sample.bytes - meanY)
    den += (sample.atSeconds - meanX) ** 2
  }
  return {
    growthBytes: end - base,
    baseBytes: base,
    slopeBytesPerHour: den ? (num / den) * 3600 : 0,
  }
}

export function evaluateLoadReport(report: LoadReport): LoadEvaluation {
  const failures: BudgetFailure[] = []
  const stages: StageMetrics[] = []
  const fail = (stage: string, budget: string, value: number | string, limit: number | string) =>
    failures.push({ stage, budget, value, limit })
  if (!report.stages.length) fail('relatório', 'etapas', 0, '≥ 1')
  for (const stage of report.stages) {
    const load = stage.kind !== 'caos'
    const admissionP95 = percentile(stage.admissionMs, 0.95)
    const ackP95 = percentile(stage.ackMs, 0.95)
    const gapP99 = histogramQuantile(stage.snapshotGaps, 0.99)
    if (load && admissionP95 > LOAD_BUDGETS.admissionP95Ms)
      fail(stage.name, 'admissão p95 (ms)', admissionP95, LOAD_BUDGETS.admissionP95Ms)
    const kernel: StageMetrics['kernelWorkP95Ms'] = {}
    for (const dimension of load ? stage.dimensions : []) {
      const histogram = stage.kernelWorkMs[dimension]
      const p95 = histogram ? histogramQuantile(histogram, 0.95) : null
      kernel[dimension] = p95
      const limit = LOAD_BUDGETS.kernelWorkP95Ms[dimension]
      if (p95 === null) fail(stage.name, `CPU por tick ${dimension} p95 (ms)`, 'sem medição', limit)
      else if (p95 > limit) fail(stage.name, `CPU por tick ${dimension} p95 (ms)`, p95, limit)
    }
    // O pior nó decide: um nó com o laço travado atrasa todas as salas dele.
    const loops = stage.eventLoopLagMs.map((histogram) => histogramQuantile(histogram, 0.99))
    const loopP99 = loops.length
      ? Math.max(...loops.map((value) => value ?? Number.POSITIVE_INFINITY))
      : null
    if (load && loopP99 === null)
      fail(stage.name, 'laço de eventos p99 (ms)', 'sem medição', LOAD_BUDGETS.eventLoopP99Ms)
    else if (load && loopP99 !== null && loopP99 > LOAD_BUDGETS.eventLoopP99Ms)
      fail(stage.name, 'laço de eventos p99 (ms)', loopP99, LOAD_BUDGETS.eventLoopP99Ms)
    const maxOutput = stage.roomOutputBytesPerSecond.length
      ? Math.max(...stage.roomOutputBytesPerSecond)
      : 0
    // A média na janela pode passar da taxa pelo tamanho da rajada (512 KiB) dividido pela janela.
    const outputCeiling =
      LOAD_BUDGETS.roomOutputBytesPerSecond +
      LOAD_BUDGETS.roomOutputBurstBytes / Math.max(1, stage.durationSeconds)
    if (load && maxOutput > outputCeiling)
      fail(stage.name, 'saída por sala (bytes/s)', Math.round(maxOutput), Math.round(outputCeiling))
    let growth: ReturnType<typeof memoryGrowth> = null
    if (stage.soak) {
      growth = memoryGrowth(stage.memory, stage.soak.warmupSeconds)
      if (!growth)
        fail(stage.name, 'memória depois do aquecimento', 'amostras insuficientes', '≥ 10')
      else {
        const allowed = Math.max(
          LOAD_BUDGETS.memoryGrowthFloorBytes,
          growth.baseBytes * LOAD_BUDGETS.memoryGrowthRatio,
        )
        if (growth.growthBytes > allowed)
          fail(
            stage.name,
            'crescimento da memória (bytes)',
            Math.round(growth.growthBytes),
            Math.round(allowed),
          )
      }
    }
    const { invariants } = stage
    if (invariants.lostConfirmedCommands > 0)
      fail(stage.name, 'ações confirmadas perdidas', invariants.lostConfirmedCommands, 0)
    if (invariants.doubleOwnedRooms > 0)
      fail(stage.name, 'sala com dois donos', invariants.doubleOwnedRooms, 0)
    if (invariants.doubleSlots > 0) fail(stage.name, 'slot duplo', invariants.doubleSlots, 0)
    if (invariants.quotaViolations > 0)
      fail(stage.name, 'direito ou cota violado', invariants.quotaViolations, 0)
    for (const chaos of stage.chaos ?? []) {
      const label = `${stage.name}/${chaos.kind}`
      if (
        chaos.recoveryMs === null
          ? !chaos.closedClearly
          : chaos.recoveryMs > LOAD_BUDGETS.recoveryMs
      )
        fail(
          label,
          'recuperação (ms) ou encerramento claro',
          chaos.recoveryMs ?? 'sem volta nem motivo',
          LOAD_BUDGETS.recoveryMs,
        )
      if (chaos.lostConfirmedCommands > 0)
        fail(label, 'ações confirmadas perdidas', chaos.lostConfirmedCommands, 0)
      if (chaos.doubleOwned > 0) fail(label, 'sala com dois donos', chaos.doubleOwned, 0)
      if (
        chaos.speculativeRollbackMs !== null &&
        chaos.speculativeRollbackMs > LOAD_BUDGETS.speculativeRollbackMs
      )
        fail(
          label,
          'rollback especulativo (ms)',
          chaos.speculativeRollbackMs,
          LOAD_BUDGETS.speculativeRollbackMs,
        )
    }
    const failed = (samples: readonly Sample[]) =>
      samples.filter((sample) => typeof sample !== 'number').length
    stages.push({
      name: stage.name,
      admissionP95Ms: admissionP95,
      ackP50Ms: percentile(stage.ackMs, 0.5),
      ackP95Ms: ackP95,
      ackP99Ms: percentile(stage.ackMs, 0.99),
      snapshotGapP99Ms: gapP99,
      kernelWorkP95Ms: kernel,
      eventLoopP99Ms: loopP99,
      maxRoomOutputBytesPerSecond: Math.round(maxOutput),
      memoryGrowthBytes: growth ? Math.round(growth.growthBytes) : null,
      memorySlopeBytesPerHour: growth ? Math.round(growth.slopeBytesPerHour) : null,
      samples: {
        admission: stage.admissionMs.length,
        ack: stage.ackMs.length,
        failedAdmissions: failed(stage.admissionMs),
        failedAcks: failed(stage.ackMs),
      },
    })
  }
  return { passed: failures.length === 0, failures, stages }
}
