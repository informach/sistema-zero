import type { PublicationWithdrawal } from '@sistemazero/core/multiplayer/publication-withdrawal'
import { and, eq, inArray } from 'drizzle-orm'
import { errorLogFields } from '../../infrastructure/observability/error-fields'
import { rooms } from '../../infrastructure/persistence/drizzle/schema'
import type { MultiplayerDatabase } from '../../infrastructure/persistence/drizzle/transaction'

/** Quantas salas são avisadas ao mesmo tempo. */
const PARALLEL = 8

/**
 * Aviso de publicação retirada (MP-25): o Hub avisa que um post do Estúdio saiu do ar. Acha as
 * salas abertas daquela publicação e manda o nó dono de cada uma conferir já, pela fonte de sempre,
 * se a publicação continua no ar. O aviso sozinho não fecha nada. A sala em retomada (sem dono
 * vivo) confere a publicação na reconferência de antes de reabrir.
 */
export class PublicationWithdrawalService<Node> {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      /** O dono da sala aberta: este processo (`self`), outro nó, ou `null` (sem dono vivo). */
      owner(roomId: string): Promise<'self' | Node | null>
      /** Manda a sala conferir a publicação (aqui ou no nó dono). Falha numa não para as outras. */
      check(roomId: string, owner: 'self' | Node): Promise<void>
      log?: (event: string, fields: Record<string, unknown>) => void
    },
  ) {}

  async notify(notice: PublicationWithdrawal): Promise<{ rooms: number }> {
    const affected = await this.deps.db
      .select({ id: rooms.id })
      .from(rooms)
      .where(
        and(
          eq(rooms.originKind, 'publication'),
          eq(rooms.publicationId, notice.publicationId.toLowerCase()),
          inArray(rooms.status, ['lobby', 'running', 'recovering']),
        ),
      )
      .limit(200)
    let reached = 0
    for (let index = 0; index < affected.length; index += PARALLEL) {
      const batch = affected.slice(index, index + PARALLEL)
      const results = await Promise.all(batch.map(({ id }) => this.reach(id)))
      reached += results.filter(Boolean).length
    }
    this.deps.log?.('publication.withdrawn_notice', {
      reason: notice.reason,
      rooms: affected.length,
      reached,
    })
    return { rooms: reached }
  }

  private async reach(roomId: string): Promise<boolean> {
    try {
      const owner = await this.deps.owner(roomId)
      if (!owner) return false
      await this.deps.check(roomId, owner)
      return true
    } catch (error) {
      this.deps.log?.('publication.room_failed', {
        roomId,
        ...errorLogFields(error),
      })
      return false
    }
  }
}
