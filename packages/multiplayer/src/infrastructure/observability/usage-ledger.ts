import type { CapacityRefusalCause } from '@sistemazero/core/multiplayer/admin-rooms'
import { lt, sql } from 'drizzle-orm'
import { capacityUsageHourly } from '../persistence/drizzle/schema-operations'
import type { MultiplayerDatabase } from '../persistence/drizzle/transaction'
import type { ResourceReader } from './resources'

/** O agregado sem identificação fica 13 meses (MP-55). */
const RETENTION_MS = 396 * 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

const REFUSAL_FIELD = {
  'global-rooms': 'refusedGlobalRooms',
  'node-rooms': 'refusedNodeRooms',
  'node-memory': 'refusedNodeMemory',
  'node-draining': 'refusedNodeDraining',
} as const satisfies Record<CapacityRefusalCause, keyof typeof capacityUsageHourly.$inferInsert>

interface Pending {
  cpuSeconds: number
  memoryGbSeconds: number
  egressSnapshotBytes: number
  egressArtifactBytes: number
  journalBytes: number
  journalWrites: number
  logBytes: number
}

const empty = (): Pending => ({
  cpuSeconds: 0,
  memoryGbSeconds: 0,
  egressSnapshotBytes: 0,
  egressArtifactBytes: 0,
  journalBytes: 0,
  journalWrites: 0,
  logBytes: 0,
})

export function hourOf(at: Date): Date {
  return new Date(Math.floor(at.getTime() / HOUR_MS) * HOUR_MS)
}

/**
 * O consumo medido deste nó (MP-54), somado em memória e gravado na linha da hora a cada minuto
 * (`flush`). CPU e memória vêm do contêiner (`ResourceReader`): a CPU pela diferença do contador,
 * a memória integrada no tempo entre duas amostras (GB-segundo, como o provedor cobra). Falhou a
 * gravação, o que estava pendente continua para a próxima.
 */
export class UsageLedger {
  #pending = empty()
  #lastCpu: number | null = null
  #lastSampleAt: number | null = null
  #flushing: Promise<void> | null = null

  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      resources: ResourceReader
      clock: () => Date
    },
  ) {}

  /** Lê o contêiner e soma o que passou desde a amostra anterior. */
  sample(): void {
    const sample = this.deps.resources.sample()
    const at = this.deps.clock().getTime()
    if (this.#lastCpu !== null && sample.cpuSeconds >= this.#lastCpu)
      this.#pending.cpuSeconds += sample.cpuSeconds - this.#lastCpu
    if (this.#lastSampleAt !== null && at > this.#lastSampleAt)
      this.#pending.memoryGbSeconds +=
        (sample.memoryUsedBytes / 1e9) * ((at - this.#lastSampleAt) / 1000)
    this.#lastCpu = sample.cpuSeconds
    this.#lastSampleAt = at
  }

  egress(kind: 'snapshot' | 'artifact', bytes: number): void {
    if (!(bytes > 0)) return
    if (kind === 'snapshot') this.#pending.egressSnapshotBytes += bytes
    else this.#pending.egressArtifactBytes += bytes
  }

  journal(bytes: number): void {
    this.#pending.journalWrites += 1
    if (bytes > 0) this.#pending.journalBytes += bytes
  }

  log(bytes: number): void {
    if (bytes > 0) this.#pending.logBytes += bytes
  }

  /** A sala nova recusada por capacidade: grava na hora (a recusa é rara e a operação precisa ver). */
  async refused(cause: CapacityRefusalCause): Promise<void> {
    const field = REFUSAL_FIELD[cause]
    await this.deps.db
      .insert(capacityUsageHourly)
      .values({ hour: hourOf(this.deps.clock()), [field]: 1 })
      .onConflictDoUpdate({
        target: capacityUsageHourly.hour,
        set: { [field]: sql`${capacityUsageHourly[field]} + 1`, updatedAt: sql`now()` },
      })
  }

  /** Grava o pendente na hora corrente (somando ao que os outros nós gravaram). */
  flush(): Promise<void> {
    this.#flushing ??= this.#flush().finally(() => {
      this.#flushing = null
    })
    return this.#flushing
  }

  async #flush(): Promise<void> {
    const pending = this.#pending
    this.#pending = empty()
    const now = this.deps.clock()
    const add = (column: keyof Pending) =>
      sql`${capacityUsageHourly[column]} + excluded.${sql.identifier(capacityUsageHourly[column].name)}`
    try {
      await this.deps.db
        .insert(capacityUsageHourly)
        .values({ hour: hourOf(now), ...rounded(pending) })
        .onConflictDoUpdate({
          target: capacityUsageHourly.hour,
          set: {
            cpuSeconds: add('cpuSeconds'),
            memoryGbSeconds: add('memoryGbSeconds'),
            egressSnapshotBytes: add('egressSnapshotBytes'),
            egressArtifactBytes: add('egressArtifactBytes'),
            journalBytes: add('journalBytes'),
            journalWrites: add('journalWrites'),
            logBytes: add('logBytes'),
            updatedAt: sql`now()`,
          },
        })
      await this.deps.db
        .delete(capacityUsageHourly)
        .where(lt(capacityUsageHourly.hour, new Date(now.getTime() - RETENTION_MS)))
    } catch (error) {
      // Nada se perde: o pendente volta e soma com o que vier até a próxima tentativa.
      for (const key of Object.keys(pending) as (keyof Pending)[])
        this.#pending[key] += pending[key]
      throw error
    }
  }
}

/** Os contadores inteiros vão como inteiros; CPU e memória ficam com casas. */
function rounded(pending: Pending): Pending {
  return {
    cpuSeconds: pending.cpuSeconds,
    memoryGbSeconds: pending.memoryGbSeconds,
    egressSnapshotBytes: Math.round(pending.egressSnapshotBytes),
    egressArtifactBytes: Math.round(pending.egressArtifactBytes),
    journalBytes: Math.round(pending.journalBytes),
    journalWrites: Math.round(pending.journalWrites),
    logBytes: Math.round(pending.logBytes),
  }
}
