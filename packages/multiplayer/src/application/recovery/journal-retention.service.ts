import { and, asc, count, desc, eq, gt, isNull, lt, lte, ne } from 'drizzle-orm'
import type {
  CheckpointBlobLister,
  CheckpointBlobStore,
} from '../../domain/ports/checkpoint-blob-store.port'
import {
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
 */
export const CLOSED_ROOM_RETENTION_MS = 24 * 60 * 60_000
/** Checkpoints que uma sala aberta guarda: o mais novo e um de reserva. */
export const KEPT_CHECKPOINTS = 2
const ROOMS_PER_SWEEP = 20
const OBJECTS_PER_ROOM = 5_000

/**
 * Retenção do diário (6.5, MP-23):
 * - sala FECHADA há mais de um dia: apaga as linhas do diário (comandos, checkpoints, lotes de
 *   entrada) e TODOS os objetos privados dela pelo prefixo, inclusive os órfãos (enviados sem a
 *   linha no banco) e a cópia das regras; registra em `room_journal_purges`;
 * - sala ABERTA (compactação): guarda os dois checkpoints mais novos e apaga os mais antigos e os
 *   lotes que terminam antes do de reserva. A linha sai antes do objeto: a retomada nunca aponta
 *   para um objeto apagado. Objeto que falhar ao apagar vira órfão e sai quando a sala fechar.
 * Os comandos (deduplicação das operações) da sala aberta ficam: são pequenos e a retomada os lê.
 * Duas réplicas na mesma volta só repetem apagamentos: tudo aqui é idempotente.
 */
export class JournalRetentionService {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      blobs: CheckpointBlobStore & CheckpointBlobLister
      clock: () => Date
      log?: (event: string, fields: Record<string, unknown>) => void
    },
  ) {}

  async sweep(): Promise<{ purged: number; compacted: number }> {
    const purged = await this.purgeClosed()
    const compacted = await this.compactOpen()
    return { purged, compacted }
  }

  /** As salas fechadas há mais de um dia e ainda não limpas. */
  async purgeClosed(): Promise<number> {
    const cutoff = new Date(this.deps.clock().getTime() - CLOSED_ROOM_RETENTION_MS)
    const due = await this.deps.db
      .select({ id: rooms.id })
      .from(rooms)
      .leftJoin(roomJournalPurges, eq(roomJournalPurges.roomId, rooms.id))
      .where(
        and(
          eq(rooms.status, 'closed'),
          lte(rooms.closedAt, cutoff),
          isNull(roomJournalPurges.roomId),
        ),
      )
      .orderBy(asc(rooms.closedAt))
      .limit(ROOMS_PER_SWEEP)
    let purged = 0
    for (const { id } of due) {
      try {
        if (await this.purgeRoom(id)) purged++
      } catch (error) {
        this.deps.log?.('retention.purge_failed', {
          roomId: id,
          name: error instanceof Error ? error.name : 'unknown',
        })
      }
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
    for (const key of keys) await this.deps.blobs.delete(key)
    if (keys.length >= OBJECTS_PER_ROOM) return false
    await this.deps.db
      .insert(roomJournalPurges)
      .values({ roomId, purgedAt: this.deps.clock(), objects: keys.length })
      .onConflictDoNothing()
    return true
  }

  /** As salas não fechadas com mais checkpoints do que os que precisam guardar. */
  async compactOpen(): Promise<number> {
    const crowded = await this.deps.db
      .select({ id: roomCheckpoints.roomId })
      .from(roomCheckpoints)
      .innerJoin(rooms, eq(rooms.id, roomCheckpoints.roomId))
      .where(ne(rooms.status, 'closed'))
      .groupBy(roomCheckpoints.roomId)
      .having(gt(count(), KEPT_CHECKPOINTS))
      .limit(ROOMS_PER_SWEEP)
    let compacted = 0
    for (const { id } of crowded) {
      try {
        await this.compactRoom(id)
        compacted++
      } catch (error) {
        this.deps.log?.('retention.compact_failed', {
          roomId: id,
          name: error instanceof Error ? error.name : 'unknown',
        })
      }
    }
    return compacted
  }

  private async compactRoom(roomId: string): Promise<void> {
    const doomed = await this.deps.db.transaction(async (tx) => {
      // A mesma ordem da retomada (`journalRows`): o mais novo por tick e geração.
      const kept = await tx
        .select({ tick: roomCheckpoints.tick })
        .from(roomCheckpoints)
        .where(eq(roomCheckpoints.roomId, roomId))
        .orderBy(desc(roomCheckpoints.tick), desc(roomCheckpoints.generation))
        .limit(KEPT_CHECKPOINTS)
      const reserve = kept.at(-1)
      if (kept.length < KEPT_CHECKPOINTS || !reserve) return []
      const checkpoints = await tx
        .delete(roomCheckpoints)
        .where(and(eq(roomCheckpoints.roomId, roomId), lt(roomCheckpoints.tick, reserve.tick)))
        .returning({ blobRef: roomCheckpoints.blobRef })
      // Lotes que terminam até o checkpoint de reserva: a retomada por qualquer um dos dois só lê
      // os lotes depois dele.
      const batches = await tx
        .delete(roomInputBatches)
        .where(
          and(eq(roomInputBatches.roomId, roomId), lte(roomInputBatches.lastTick, reserve.tick)),
        )
        .returning({ blobRef: roomInputBatches.blobRef })
      return [...checkpoints, ...batches].map((row) => row.blobRef)
    })
    for (const key of doomed) {
      try {
        await this.deps.blobs.delete(key)
      } catch {
        // Fica órfão: sai junto com a sala quando ela fechar (pelo prefixo).
      }
    }
  }
}
