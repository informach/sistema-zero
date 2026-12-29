import { MULTIPLAYER_ERRORS } from '@sistemazero/core/multiplayer'
import { CAPACITY_LEVELS, CAPACITY_REFUSAL_CAUSES } from '@sistemazero/core/multiplayer/admin-rooms'

/**
 * Métricas do serviço de salas (MP-54), por processo, no formato de texto do Prometheus em
 * `GET /internal/v1/metrics` (só com o token interno).
 *
 * Cardinalidade fechada: cada métrica declara os NOMES e os VALORES possíveis dos rótulos. Valor
 * fora da lista vira `other`, então um id de sala, de perfil ou de conta nunca vira série nova
 * (o número de séries é o produto das listas, conhecido antes de o serviço subir).
 */

type LabelSpec = Readonly<Record<string, readonly string[]>>
type Labels<S extends LabelSpec> = { readonly [K in keyof S]: string }

const OTHER = 'other'
const NAME = /^mp_[a-z0-9_]{1,60}$/

function seriesKey<S extends LabelSpec>(spec: S, labels: Labels<S> | undefined): string {
  if (!labels) return ''
  return Object.keys(spec)
    .sort()
    .map((key) => {
      const allowed = spec[key] ?? []
      const value = labels[key as keyof S] as string | undefined
      return `${key}="${value !== undefined && allowed.includes(value) ? value : OTHER}"`
    })
    .join(',')
}

const formatNumber = (value: number) =>
  Number.isFinite(value) ? String(value) : value > 0 ? '+Inf' : value < 0 ? '-Inf' : 'NaN'

abstract class Metric {
  constructor(
    readonly name: string,
    readonly help: string,
  ) {
    if (!NAME.test(name)) throw new Error(`Nome de métrica inválido: ${name}`)
  }
  abstract readonly type: 'counter' | 'gauge' | 'histogram'
  abstract lines(): string[]
  abstract series(): number
}

export class Counter<S extends LabelSpec = Record<never, never>> extends Metric {
  readonly type = 'counter'
  readonly #values = new Map<string, number>()
  constructor(
    name: string,
    help: string,
    readonly spec: S = {} as S,
  ) {
    super(name, help)
  }
  inc(labels?: Labels<S>, by = 1) {
    if (!(by >= 0) || !Number.isFinite(by)) return
    const key = seriesKey(this.spec, labels)
    this.#values.set(key, (this.#values.get(key) ?? 0) + by)
  }
  value(labels?: Labels<S>): number {
    return this.#values.get(seriesKey(this.spec, labels)) ?? 0
  }
  series() {
    return this.#values.size
  }
  lines() {
    return [...this.#values].map(
      ([key, value]) => `${this.name}${key ? `{${key}}` : ''} ${formatNumber(value)}`,
    )
  }
}

/** Medida lida na hora da coleta (salas, pessoas, memória): `null` não publica a série. */
export class Gauge extends Metric {
  readonly type = 'gauge'
  #value: number | null = null
  constructor(
    name: string,
    help: string,
    private readonly read?: () => number | null,
  ) {
    super(name, help)
  }
  set(value: number | null) {
    this.#value = value
  }
  current(): number | null {
    return this.read ? this.read() : this.#value
  }
  series() {
    return this.current() === null ? 0 : 1
  }
  lines() {
    const value = this.current()
    return value === null ? [] : [`${this.name} ${formatNumber(value)}`]
  }
}

export class Histogram<S extends LabelSpec = Record<never, never>> extends Metric {
  readonly type = 'histogram'
  readonly #series = new Map<string, { buckets: number[]; sum: number; count: number }>()
  constructor(
    name: string,
    help: string,
    readonly bounds: readonly number[],
    readonly spec: S = {} as S,
  ) {
    super(name, help)
    for (let index = 1; index < bounds.length; index++)
      if (!((bounds[index] ?? 0) > (bounds[index - 1] ?? 0)))
        throw new Error('Os limites do histograma precisam crescer.')
  }
  observe(value: number, labels?: Labels<S>) {
    if (!Number.isFinite(value) || value < 0) return
    const key = seriesKey(this.spec, labels)
    let entry = this.#series.get(key)
    if (!entry) {
      entry = { buckets: this.bounds.map(() => 0), sum: 0, count: 0 }
      this.#series.set(key, entry)
    }
    for (let index = 0; index < this.bounds.length; index++)
      if (value <= (this.bounds[index] ?? 0)) entry.buckets[index] = (entry.buckets[index] ?? 0) + 1
    entry.sum += value
    entry.count++
  }
  /** O quantil aproximado pelo limite do balde (para os testes e o relatório). */
  quantile(q: number, labels?: Labels<S>): number | null {
    const entry = this.#series.get(seriesKey(this.spec, labels))
    if (!entry?.count) return null
    const target = Math.ceil(q * entry.count)
    for (let index = 0; index < this.bounds.length; index++)
      if ((entry.buckets[index] ?? 0) >= target) return this.bounds[index] ?? null
    return Number.POSITIVE_INFINITY
  }
  count(labels?: Labels<S>): number {
    return this.#series.get(seriesKey(this.spec, labels))?.count ?? 0
  }
  series() {
    return this.#series.size
  }
  lines() {
    const lines: string[] = []
    for (const [key, entry] of this.#series) {
      const prefix = key ? `${key},` : ''
      this.bounds.forEach((bound, index) => {
        lines.push(`${this.name}_bucket{${prefix}le="${bound}"} ${entry.buckets[index] ?? 0}`)
      })
      lines.push(`${this.name}_bucket{${prefix}le="+Inf"} ${entry.count}`)
      lines.push(`${this.name}_sum${key ? `{${key}}` : ''} ${formatNumber(entry.sum)}`)
      lines.push(`${this.name}_count${key ? `{${key}}` : ''} ${entry.count}`)
    }
    return lines
  }
}

/** Baldes em milissegundos: do tick de 30 Hz (33 ms) até a criação de sala (10 s da borda). */
const MS_BUCKETS = [1, 2, 5, 10, 20, 33, 50, 100, 250, 500, 1_000, 2_000, 5_000, 10_000]
/** Baldes finos (MP-58): os orçamentos de 2 ms, 5 ms e 20 ms caem num limite exato. */
const FINE_MS_BUCKETS = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 7.5, 10, 15, 20, 33, 50, 100, 250, 1_000]

const ERROR_CODES = Object.keys(MULTIPLAYER_ERRORS)
const CAUSES = [...CAPACITY_REFUSAL_CAUSES, 'none']

/** As fontes lidas na hora da coleta (o processo as liga depois de subir). */
export interface MetricSources {
  localRooms?: () => number | null
  playersConnected?: () => number | null
  kernelProcesses?: () => number | null
  kernelInFlight?: () => number | null
  memoryUsedBytes?: () => number | null
  memoryLimitBytes?: () => number | null
  cpuSeconds?: () => number | null
  activeRooms?: () => number | null
  globalOpenRooms?: () => number | null
}

/** As métricas do serviço, com nomes e rótulos fixos. */
export class MultiplayerMetrics {
  readonly roomCreateMs = new Histogram('mp_room_create_ms', 'Criação de sala (ms).', MS_BUCKETS, {
    outcome: ['created', 'refused', 'failed', 'preparing'],
  })
  readonly tickStepMs = new Histogram(
    'mp_tick_step_ms',
    'Passo do kernel por tick, ida e volta ao processo do pool (ms).',
    MS_BUCKETS,
  )
  readonly ackLatencyMs = new Histogram(
    'mp_ack_latency_ms',
    'Da chegada da ação ao ACK depois do diário durável (ms).',
    MS_BUCKETS,
  )
  readonly noticeCloseMs = new Histogram(
    'mp_notice_close_ms',
    'Do aviso imediato (revogação ou publicação retirada) ao fechamento que ele causou (ms).',
    [...MS_BUCKETS, 15_000, 30_000, 60_000],
  )
  readonly reconnectMs = new Histogram(
    'mp_reconnect_ms',
    'Da queda da conexão à volta da mesma pessoa na sala (ms).',
    [...MS_BUCKETS, 30_000, 60_000],
  )
  readonly refusals = new Counter('mp_refusals_total', 'Recusas por código e causa.', {
    code: ERROR_CODES,
    cause: CAUSES,
  })
  readonly capacityAlerts = new Counter(
    'mp_capacity_alerts_total',
    'Mudanças do nível de alerta da capacidade.',
    { level: CAPACITY_LEVELS },
  )
  readonly outputBytes = new Counter('mp_output_bytes_total', 'Bytes enviados às telas.', {
    kind: ['snapshot', 'artifact'],
  })
  readonly journalBytes = new Counter(
    'mp_journal_bytes_total',
    'Bytes gravados no armazenamento privado (os checkpoints; o diário vai ao banco, MP-58).',
  )
  readonly journalWrites = new Counter(
    'mp_journal_writes_total',
    'Gravações no armazenamento privado (os checkpoints; o diário vai ao banco, MP-58).',
  )
  readonly logBytes = new Counter('mp_log_bytes_total', 'Bytes de log escritos pelo serviço.')
  /** MP-58: o tempo de parede do passo dentro do kernel, por dimensão do jogo. */
  readonly kernelWorkMs = new Histogram(
    'mp_kernel_work_ms',
    'Passo dentro do kernel por tick (parede), sem a ida e volta ao processo (ms).',
    FINE_MS_BUCKETS,
    { dimension: ['2d', '3d'] },
  )
  /** MP-58: a CPU por tick da sala (a CPU do passo no processo do kernel), por dimensão. */
  readonly kernelCpuMs = new Histogram(
    'mp_kernel_cpu_ms',
    'CPU do passo de jogo no processo do kernel, por tick (ms).',
    FINE_MS_BUCKETS,
    { dimension: ['2d', '3d'] },
  )
  /** MP-58: o atraso do laço de eventos do processo (o relógio de 50 ms que chegou tarde). */
  readonly eventLoopLagMs = new Histogram(
    'mp_event_loop_lag_ms',
    'Atraso do laço de eventos do processo do serviço (ms).',
    FINE_MS_BUCKETS,
  )
  readonly gauges: Gauge[]
  readonly #metrics: Metric[]

  constructor(sources: MetricSources = {}) {
    const gauge = (name: string, help: string, read?: () => number | null) =>
      new Gauge(name, help, read ?? (() => null))
    this.gauges = [
      gauge('mp_rooms_local', 'Salas abertas neste processo.', sources.localRooms),
      gauge('mp_players_connected', 'Conexões nas salas deste processo.', sources.playersConnected),
      gauge('mp_kernel_processes', 'Processos do pool de kernels.', sources.kernelProcesses),
      gauge('mp_kernel_in_flight', 'Pedidos na fila do pool de kernels.', sources.kernelInFlight),
      gauge('mp_memory_used_bytes', 'Memória em uso no contêiner.', sources.memoryUsedBytes),
      gauge('mp_memory_limit_bytes', 'Limite de memória do contêiner.', sources.memoryLimitBytes),
      gauge('mp_cpu_seconds', 'CPU usada pelo contêiner (s, acumulado).', sources.cpuSeconds),
      gauge('mp_capacity_active_rooms', 'Capacidade ativa global.', sources.activeRooms),
      gauge(
        'mp_capacity_open_rooms',
        'Salas abertas no total (última contagem).',
        sources.globalOpenRooms,
      ),
    ]
    this.#metrics = [
      this.roomCreateMs,
      this.tickStepMs,
      this.ackLatencyMs,
      this.noticeCloseMs,
      this.reconnectMs,
      this.refusals,
      this.capacityAlerts,
      this.outputBytes,
      this.journalBytes,
      this.journalWrites,
      this.logBytes,
      this.kernelWorkMs,
      this.kernelCpuMs,
      this.eventLoopLagMs,
      ...this.gauges,
    ]
  }

  /** Quantas séries existem agora (o teste de cardinalidade confere que não cresce). */
  seriesCount(): number {
    return this.#metrics.reduce((total, metric) => total + metric.series(), 0)
  }

  prometheus(): string {
    const lines: string[] = []
    for (const metric of this.#metrics) {
      const body = metric.lines()
      if (!body.length) continue
      lines.push(`# HELP ${metric.name} ${metric.help}`, `# TYPE ${metric.name} ${metric.type}`)
      lines.push(...body)
    }
    return `${lines.join('\n')}\n`
  }
}
