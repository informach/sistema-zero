import type { ProfileRevocation } from '@sistemazero/core/multiplayer/profile-revocation'
import { and, eq, exists, inArray, isNotNull, ne, or, type SQL } from 'drizzle-orm'
import { errorLogFields } from '../../infrastructure/observability/error-fields'
import { roomParticipants, rooms } from '../../infrastructure/persistence/drizzle/schema'
import type { MultiplayerDatabase } from '../../infrastructure/persistence/drizzle/transaction'

/**
 * Aviso imediato (Etapa 5.5c): algo pode ter tirado o direito de alguém. Acha as salas abertas que
 * a conta abriu ou em que essas pessoas têm lugar (pela sessão gravada na reserva) e manda o nó
 * dono de cada uma reconferir na hora, pela regra de sempre. O aviso sozinho não tira ninguém.
 */
/** Quantas salas são avisadas ao mesmo tempo. */
const PARALLEL = 8

export class RevocationService<Node> {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      clock: () => Date
      /** O dono da sala aberta: este processo (`self`), outro nó, ou `null` (sem dono vivo). */
      owner(roomId: string): Promise<'self' | Node | null>
      /** Manda a sala reconferir (neste processo ou no nó dono). Falha numa sala não para as outras. */
      recheck(roomId: string, owner: 'self' | Node, notice: ProfileRevocation): Promise<void>
      log?: (event: string, fields: Record<string, unknown>) => void
    },
  ) {}

  async notify(notice: ProfileRevocation): Promise<{ rooms: number }> {
    const affected = await this.affectedRooms(notice)
    if (!affected.length) return { rooms: 0 }
    // O prazo guardado vira "agora": a sala que está voltando em outro nó (ou volta depois) lê esse
    // prazo ao abrir e reconfere na hora; a sala viva também é avisada abaixo. Sala sem
    // reconferência (prévia da equipe) fica como está.
    await this.deps.db
      .update(rooms)
      .set({ rightsRecheckAt: this.deps.clock() })
      .where(and(inArray(rooms.id, affected), isNotNull(rooms.rightsRecheckAt)))
    let reached = 0
    for (let index = 0; index < affected.length; index += PARALLEL) {
      const batch = affected.slice(index, index + PARALLEL)
      const results = await Promise.all(batch.map((roomId) => this.reach(roomId, notice)))
      reached += results.filter(Boolean).length
    }
    return { rooms: reached }
  }

  /** Manda a sala viva reconferir; sem dono vivo, ela lê o prazo gravado ao voltar. */
  private async reach(roomId: string, notice: ProfileRevocation): Promise<boolean> {
    try {
      const owner = await this.deps.owner(roomId)
      if (!owner) return false
      await this.deps.recheck(roomId, owner, notice)
      return true
    } catch (error) {
      this.deps.log?.('revocation.room_failed', {
        roomId,
        ...errorLogFields(error),
      })
      return false
    }
  }

  /** As salas abertas desta conta (como autora) ou com lugar destes perfis ou de sessões dela. */
  private async affectedRooms(notice: ProfileRevocation): Promise<string[]> {
    const account = notice.accountId?.toLowerCase() ?? null
    const profiles = [...new Set(notice.profileIds.map((id) => id.toLowerCase()))]
    const seatMatch: SQL[] = []
    if (profiles.length) seatMatch.push(inArray(roomParticipants.profileId, profiles))
    if (account) seatMatch.push(eq(roomParticipants.sessionAccountId, account))
    const roomMatch: SQL[] = []
    if (account) roomMatch.push(eq(rooms.authorAccountId, account))
    if (profiles.length) roomMatch.push(inArray(rooms.authorProfileId, profiles))
    if (seatMatch.length)
      roomMatch.push(
        exists(
          this.deps.db
            .select({ id: roomParticipants.roomId })
            .from(roomParticipants)
            .where(
              and(
                eq(roomParticipants.roomId, rooms.id),
                ne(roomParticipants.status, 'left'),
                or(...seatMatch),
              ),
            ),
        ),
      )
    if (!roomMatch.length) return []
    const rows = await this.deps.db
      .select({ id: rooms.id })
      .from(rooms)
      .where(and(inArray(rooms.status, ['lobby', 'running', 'recovering']), or(...roomMatch)))
      .limit(200)
    return rows.map((row) => row.id)
  }
}
