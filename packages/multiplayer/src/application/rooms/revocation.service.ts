import type { ProfileRevocation } from '@sistemazero/core/multiplayer/profile-revocation'
import { and, eq, exists, inArray, ne, or, type SQL } from 'drizzle-orm'
import { roomParticipants, rooms } from '../../infrastructure/persistence/drizzle/schema'
import type { MultiplayerDatabase } from '../../infrastructure/persistence/drizzle/transaction'

/**
 * Aviso imediato (Etapa 5.5c): algo pode ter tirado o direito de alguém. Acha as salas abertas que
 * a conta abriu ou em que essas pessoas têm lugar (pela sessão gravada na reserva) e manda o nó
 * dono de cada uma reconferir na hora, pela regra de sempre. O aviso sozinho não tira ninguém.
 */
export class RevocationService<Node> {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      /** O dono da sala aberta: este processo (`self`), outro nó, ou `null` (sem dono vivo). */
      owner(roomId: string): Promise<'self' | Node | null>
      /** Manda a sala reconferir (neste processo ou no nó dono). Falha numa sala não para as outras. */
      recheck(roomId: string, owner: 'self' | Node, notice: ProfileRevocation): Promise<void>
      log?: (event: string, fields: Record<string, unknown>) => void
    },
  ) {}

  async notify(notice: ProfileRevocation): Promise<{ rooms: number }> {
    const ids = await this.affectedRooms(notice)
    let reached = 0
    for (const roomId of ids) {
      try {
        const owner = await this.deps.owner(roomId)
        // Sem dono vivo, a sala está voltando em outro nó: a retomada reconfere ao abrir.
        if (!owner) continue
        await this.deps.recheck(roomId, owner, notice)
        reached++
      } catch (error) {
        this.deps.log?.('revocation.room_failed', {
          roomId,
          name: error instanceof Error ? error.name : 'unknown',
        })
      }
    }
    return { rooms: reached }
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
      .where(and(inArray(rooms.status, ['lobby', 'running']), or(...roomMatch)))
      .limit(200)
    return rows.map((row) => row.id)
  }
}
