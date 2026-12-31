import { and, asc, count, desc, eq, gt, isNull, lt, lte, ne, notExists, sql } from 'drizzle-orm'
import type {
  CheckpointBlobLister,
  CheckpointBlobStore,
} from '../../domain/ports/checkpoint-blob-store.port'
import { errorLogFields } from '../../infrastructure/observability/error-fields'
import {
  reports,
  roomCheckpoints,
  roomCommands,
  roomInputBatches,
  roomJournalPurges,
  rooms,
} from '../../infrastructure/persistence/drizzle/schema'
import type { MultiplayerDatabase } from '../../infrastructure/persistence/drizzle/transaction'

/**
 * Por quanto tempo o diário de uma sala FECHADA fica guardado (investigação de incidente). A sala
 * fechada nunca volta: depois disso, os objetos e as linhas só ocupariam espaço com dados de jogo.
 * Sala com denúncia aberta não é limpa enquanto a denúncia estiver aberta.
 */
export const CLOSED_ROOM_RETENTION_MS = 24 * 60 * 60_000
/**
 * Checkpoints que uma sala aberta guarda. A retomada usa só o mais novo; o segundo é folga contra
 * a corrida com a gravação de um checkpoint durante a compactação, não uma volta automática.
 */
export const KEPT_CHECKPOINTS = 2
const ROOMS_PER_SWEEP = 20
const OBJECTS_PER_ROOM = 5_000
/** Apagamentos de objeto ao mesmo tempo. */
const PARALLEL_DELETES = 8
/** Uma volta para de pegar sala nova depois disto (a próxima volta segue). */
const SWEEP_BUDGET_MS = 2 * 60_000
/** Sala que falhou ao limpar espera isto antes de tentar de novo (não trava a fila). */
const FAILED_RETRY_MS = 60 * 60_000

/**
 * Retenção do diário (6.5b, MP-23):
 * - sala ABERTA: logo depois de cada checkpoint, o nó dono compacta (`compactRoom`): guarda os dois
 *   checkpoints mais novos e apaga os mais antigos e os lotes que terminam até o segundo. A linha
 *   sai antes do objeto: a retomada nunca aponta para objeto apagado; objeto que falhar ao apagar
 *   vira órfão e sai quando a sala fechar. A varredura periódica é só a rede de segurança (salas
 *   mais lotadas primeiro). Os comandos (deduplicação) ficam;
 * - sala FECHADA há mais de um dia e sem denúncia aberta: apaga as linhas do diário e TODOS os
 *   objetos privados do prefixo dela (inclusive órfãos e a cópia das regras) e registra em
 *   `room_journal_purges`.
 * Duas réplicas na mesma volta só repetem apagamentos: tudo aqui é idempotente.
 */
export class JournalRetentionService {
  readonly #compacting = new Set<string>()
  readonly #failedUntil = new Map<string, number>()

  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      blobs: CheckpointBlobStore & CheckpointBlobLister
      clock: () => Date
      log?: (event: string, fields: Record<string, unknown>) => void
      /** Só testes: o relógio do prazo de cada volta (padrão `performance.now`). */
      monotonic?: () => number
    },
  ) {}

  async sweep(): Promise<{ purged: number; compacted: number }> {
    const compacted = await this.compactOpen()
    const purged = await this.purgeClosed()
    return { purged, compacted }
  }

  /** As salas fechadas há mais de um dia, sem denúncia aberta e ainda não limpas. */
  async purgeClosed(): Promise<number> {
    const now = this.deps.clock().getTime()
    const started = this.#monotonic()
    const cutoff = new Date(now - CLOSED_ROOM_RETENTION_MS)
    const due = await this.deps.db
      .select({ id: rooms.id })
      .from(rooms)
      .leftJoin(roomJournalPurges, eq(roomJournalPurges.roomId, rooms.id))
      .where(
        and(
          eq(rooms.status, 'closed'),
          lte(rooms.closedAt, cutoff),
          isNull(roomJournalPurges.roomId),
          notExists(
            this.deps.db
              .select({ id: reports.id })
              .from(reports)
              .where(and(eq(reports.roomId, rooms.id), eq(reports.status, 'open'))),
          ),
        ),
      )
      .orderBy(asc(rooms.closedAt))
      .limit(ROOMS_PER_SWEEP * 2)
    let purged = 0
    for (const { id } of due) {
      if ((this.#failedUntil.get(id) ?? 0) > now) continue
      if (this.#monotonic() - started > SWEEP_BUDGET_MS) break
      try {
        if (await this.purgeRoom(id)) purged++
        this.#failedUntil.delete(id)
      } catch (error) {
        this.#failedUntil.set(id, now + FAILED_RETRY_MS)
        this.deps.log?.('retention.purge_failed', {
          roomId: id,
          ...errorLogFields(error),
        })
      }
      if (purged >= ROOMS_PER_SWEEP) break
    }
    return purged
  }

  /** `true` quando a sala ficou limpa; `false` quando ainda sobram objetos (a volta seguinte segue). */
  private async purgeRoom(roomId: string): Promise<boolean> {
    await this.deps.db.transaction(async (tx) => {
      await tx.delete(roomInputBatches).where(eq(roomInputBatches.roomId, roomId))
      await tx.delete(roomCheckpoints).where(eq(roomCheckpoints.roomId, roomId))
      await tx.delete(roomCommands).where(eq(roomCommands.roomId, roomId))
    })
    const keys = await this.deps.blobs.list(`rooms/${roomId}/`, OBJECTS_PER_ROOM)
    await this.#deleteAll(keys, true)
    if (keys.length >= OBJECTS_PER_ROOM) return false
    await this.deps.db
      .insert(roomJournalPurges)
      .values({ roomId, purgedAt: this.deps.clock(), objects: keys.length })
      .onConflictDoNothing()
    return true
  }

  /** A rede de segurança: as salas não fechadas mais lotadas de checkpoints primeiro. */
  async compactOpen(): Promise<number> {
    const crowded = await this.deps.db
      .select({ id: roomCheckpoints.roomId, total: count() })
      .from(roomCheckpoints)
      .innerJoin(rooms, eq(rooms.id, roomCheckpoints.roomId))
      .where(ne(rooms.status, 'closed'))
      .groupBy(roomCheckpoints.roomId)
      .having(gt(count(), KEPT_CHECKPOINTS))
      .orderBy(desc(count()))
      .limit(ROOMS_PER_SWEEP)
    let compacted = 0
    for (const { id } of crowded) {
      try {
        if (await this.compactRoom(id)) compacted++
      } catch (error) {
        this.deps.log?.('retention.compact_failed', {
          roomId: id,
          ...errorLogFields(error),
        })
      }
    }
    return compacted
  }

  /**
   * Compacta uma sala aberta (chamado pelo nó dono depois de cada checkpoint). `false`: outra
   * compactação desta sala já está em curso neste processo, ou não havia o que apagar.
   */
  async compactRoom(roomId: string): Promise<boolean> {
    if (this.#compacting.has(roomId)) return false
    this.#compacting.add(roomId)
    try {
      const doomed = await this.deps.db.transaction(async (tx) => {
        // A mesma ordem da retomada (`journalRows`): o mais novo por tick e geração.
        const kept = await tx
          .select({ tick: roomCheckpoints.tick })
          .from(roomCheckpoints)
          .where(eq(roomCheckpoints.roomId, roomId))
          .orderBy(desc(roomCheckpoints.tick), desc(roomCheckpoints.generation))
          .limit(KEPT_CHECKPOINTS)
        const reserve = kept.at(-1)
        if (kept.length < KEPT_CHECKPOINTS || !reserve) return { keys: [], removed: 0 }
        const checkpoints = await tx
          .delete(roomCheckpoints)
          .where(and(eq(roomCheckpoints.roomId, roomId), lt(roomCheckpoints.tick, reserve.tick)))
          .returning({ blobRef: roomCheckpoints.blobRef })
        // Lotes que terminam até o segundo checkpoint: a retomada só lê os lotes depois do mais
        // novo, que é maior que ele.
        const batches = await tx
          .delete(roomInputBatches)
          .where(
            and(eq(roomInputBatches.roomId, roomId), lte(roomInputBatches.lastTick, reserve.tick)),
          )
          .returning({
            blobRef: roomInputBatches.blobRef,
            stored: sql<boolean>`${roomInputBatches.inlineBlob} is null`,
          })
        // MP-58: o lote da cauda morava só na linha; nenhum objeto a apagar no armazenamento.
        return {
          keys: [
            ...checkpoints.map((row) => row.blobRef),
            ...batches.filter((row) => row.stored).map((row) => row.blobRef),
          ],
          removed: checkpoints.length + batches.length,
        }
      })
      // Objeto que falhar ao apagar fica órfão e sai junto com a sala quando ela fechar.
      await this.#deleteAll(doomed.keys, false)
      return doomed.removed > 0
    } finally {
      this.#compacting.delete(roomId)
    }
  }

  /** Apaga os objetos de 8 em 8. `strict`: a primeira falha sobe (a limpeza tenta de novo depois). */
  async #deleteAll(keys: readonly string[], strict: boolean): Promise<void> {
    for (let index = 0; index < keys.length; index += PARALLEL_DELETES) {
      const batch = keys.slice(index, index + PARALLEL_DELETES)
      const results = await Promise.allSettled(batch.map((key) => this.deps.blobs.delete(key)))
      const failed = results.find((result) => result.status === 'rejected')
      if (strict && failed?.status === 'rejected') throw failed.reason
    }
  }

  #monotonic(): number {
    return (this.deps.monotonic ?? (() => performance.now()))()
  }
}
