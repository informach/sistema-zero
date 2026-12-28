import type { Logger } from '@sistemazero/core/logging'
import type { accessDecisionAudit } from './schema'

type Row = typeof accessDecisionAudit.$inferInsert
type Pending = {
  rows: Row[]
  done: {
    promise: Promise<void>
    resolve: () => void
    reject: (reason: unknown) => void
  }
  timer: ReturnType<typeof setTimeout>
}

// Uma página qualifica quatro bibliotecas em paralelo. Limitar também as rajadas de outras telas.
const LIMIT = 4
const WINDOW_MS = 2

/**
 * Só agrupa a escrita de decisões já verificadas do mesmo ator e perfil. Uma linha e um id por
 * decisão. A promessa de cada chamada só resolve depois que o PostgreSQL confirma o INSERT inteiro.
 * Nunca compartilhar uma decisão, repetir um commit incerto ou deslocar a janela de autoridade.
 */
export class DecisionAuditWriter {
  private readonly pending = new Map<string, Pending>()
  private since = performance.now()
  private rows = 0
  private writes = 0
  private slow = 0
  private peak = 0

  constructor(
    private readonly insert: (rows: Row[]) => Promise<void>,
    private readonly logger?: Logger,
  ) {}

  append(row: Row): Promise<void> {
    const key = `${row.actorUserId}:${row.profileId}`
    let batch = this.pending.get(key)
    if (!batch) {
      batch = {
        rows: [],
        done: Promise.withResolvers<void>(),
        timer: setTimeout(() => this.flush(key), WINDOW_MS),
      }
      this.pending.set(key, batch)
    }
    batch.rows.push(row)
    if (batch.rows.length === LIMIT) this.flush(key)
    return batch.done.promise
  }

  private flush(key: string) {
    const batch = this.pending.get(key)
    if (!batch) return
    this.pending.delete(key)
    clearTimeout(batch.timer)
    void this.persist(batch.rows).then(batch.done.resolve, batch.done.reject)
  }

  private async persist(rows: Row[]) {
    const start = performance.now()
    await this.insert(rows)
    if (!this.logger) return
    // Somente medidas agregadas, sem ids, recursos ou dados de contas.
    const end = performance.now()
    const elapsed = end - start
    this.rows += rows.length
    this.writes++
    if (elapsed >= 500) this.slow++
    this.peak = Math.max(this.peak, elapsed)
    if (end - this.since < 60_000) return
    this.logger.info('access.audit.writes', {
      decisions: this.rows,
      inserts: this.writes,
      slowInserts: this.slow,
      peakMs: Math.round(this.peak),
    })
    this.rows = this.writes = this.slow = this.peak = 0
    this.since = end
  }
}
