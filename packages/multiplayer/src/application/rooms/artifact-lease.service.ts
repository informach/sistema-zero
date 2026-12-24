import { STUDIO_ROOM_PIN_LEASE_MS } from '@sistemazero/core/studio/artifact-authorization'
import { and, asc, eq, isNotNull, isNull, lt, ne } from 'drizzle-orm'
import type { RoomArtifactLeases } from '../../domain/ports/room-artifact-lease.port'
import { rooms } from '../../infrastructure/persistence/drizzle/schema'
import type { MultiplayerDatabase } from '../../infrastructure/persistence/drizzle/transaction'

/** Quantos pins cada volta da varredura solta e quantos renova (cada um é um pedido ao Worker). */
export const ARTIFACT_LEASE_SWEEP_LIMIT = 16
/** Renova quando falta menos da metade do prazo do pin. */
export const ARTIFACT_LEASE_RENEW_BEFORE_MS = STUDIO_ROOM_PIN_LEASE_MS / 2
/** A sala cujo pedido ao Worker falhou espera isto antes da próxima tentativa da varredura. */
export const ARTIFACT_LEASE_RETRY_MS = 60_000

/**
 * O pin da revisão da publicação (MP-27) segue a sala: gravado com ela na criação, renovado
 * enquanto ela está aberta e solto quando ela fecha, uma vez (`artifact_released_at`).
 *
 * - Soltar: logo depois do commit do fechamento (`watchClosedRoomsWithLease` → `releaseRoom`) e,
 *   de novo, na varredura, para as salas fechadas com o pin ainda preso (rede fora, Worker fora,
 *   processo que caiu entre o commit e o pedido). Idempotente: o Worker responde 404 para o pin que não conhece,
 *   e a gravação só acontece uma vez (`artifact_released_at is null`, guarda da 0024).
 * - Renovar: a varredura renova os pins das salas abertas quando falta menos da metade do prazo e
 *   grava o novo prazo (só avança). Falhou, a sala segue; o pin vencido não muda o jogo da sala,
 *   que já tem a cópia conferida (memória e `DurableRoomArtifacts`).
 *
 * Qualquer réplica faz isso; duas fazendo ao mesmo tempo só repetem o pedido idempotente.
 */
export class ArtifactLeaseService {
  readonly #retryAt = new Map<string, number>()

  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      leases: RoomArtifactLeases
      clock: () => Date
      limit?: number
      log?: (event: string, details?: Record<string, unknown>) => void
    },
  ) {}

  /** Solta o pin de UMA sala fechada (o aviso depois do commit). `true` quando ficou solto. */
  async releaseRoom(roomId: string): Promise<boolean> {
    const [room] = await this.deps.db
      .select({
        id: rooms.id,
        status: rooms.status,
        url: rooms.artifactLeaseUrl,
        until: rooms.artifactLeaseUntil,
        releasedAt: rooms.artifactReleasedAt,
      })
      .from(rooms)
      .where(eq(rooms.id, roomId.toLowerCase()))
    if (room?.status !== 'closed' || !room.url) return false
    if (room.releasedAt) return true
    return this.#release(room.id, room.url, room.until)
  }

  /** Uma volta: solta os pins das salas fechadas e renova os das abertas, com limite. */
  async sweep(): Promise<{ released: number; renewed: number; failed: number }> {
    const limit = this.deps.limit ?? ARTIFACT_LEASE_SWEEP_LIMIT
    const now = this.deps.clock()
    this.#forgetExpired(now.getTime())
    let released = 0
    let renewed = 0
    let failed = 0
    const toRelease = await this.deps.db
      .select({ id: rooms.id, url: rooms.artifactLeaseUrl, until: rooms.artifactLeaseUntil })
      .from(rooms)
      .where(
        and(
          eq(rooms.status, 'closed'),
          isNotNull(rooms.artifactLeaseUrl),
          isNull(rooms.artifactReleasedAt),
        ),
      )
      .orderBy(asc(rooms.closedAt), asc(rooms.id))
      .limit(limit + this.#retryAt.size)
    for (const room of toRelease.filter((r) => !this.#retryAt.has(r.id)).slice(0, limit)) {
      if (!room.url) continue
      if (await this.#release(room.id, room.url, room.until)) released++
      else failed++
    }
    const toRenew = await this.deps.db
      .select({ id: rooms.id, url: rooms.artifactLeaseUrl, until: rooms.artifactLeaseUntil })
      .from(rooms)
      .where(
        and(
          ne(rooms.status, 'closed'),
          isNotNull(rooms.artifactLeaseUrl),
          isNull(rooms.artifactReleasedAt),
          lt(rooms.artifactLeaseUntil, new Date(now.getTime() + ARTIFACT_LEASE_RENEW_BEFORE_MS)),
        ),
      )
      .orderBy(asc(rooms.artifactLeaseUntil), asc(rooms.id))
      .limit(limit + this.#retryAt.size)
    for (const room of toRenew.filter((r) => !this.#retryAt.has(r.id)).slice(0, limit)) {
      if (!room.url || !room.until) continue
      if (await this.#renew(room.id, room.url, room.until)) renewed++
      else failed++
    }
    return { released, renewed, failed }
  }

  async #release(roomId: string, url: string, until: Date | null): Promise<boolean> {
    let released = false
    try {
      released = await this.deps.leases.release(url)
    } catch {
      released = false
    }
    // O pin sem renovação já venceu no Worker (ele não renova nem serve pin vencido): solto, mesmo
    // que o DELETE não passe (segredo trocado, Worker fora). Assim a repetição tem fim.
    if (!released && until && until.getTime() <= this.deps.clock().getTime()) {
      this.deps.log?.('rooms.artifact_lease_expired', { roomId })
      released = true
    }
    if (!released) {
      this.#retryLater(roomId)
      return false
    }
    // A sala fechada aceita só esta gravação, uma vez (guarda da 0024).
    await this.deps.db
      .update(rooms)
      .set({ artifactReleasedAt: this.deps.clock() })
      .where(
        and(eq(rooms.id, roomId), eq(rooms.status, 'closed'), isNull(rooms.artifactReleasedAt)),
      )
    this.#retryAt.delete(roomId)
    return true
  }

  async #renew(roomId: string, url: string, current: Date): Promise<boolean> {
    let until: Date | null = null
    try {
      until = await this.deps.leases.renew(url)
    } catch {
      until = null
    }
    if (!until || until.getTime() <= current.getTime()) {
      this.#retryLater(roomId)
      this.deps.log?.('rooms.artifact_lease_renew_failed', { roomId })
      return false
    }
    // Só a sala aberta, e o prazo só avança (a sala que fechou no meio fica para soltar).
    await this.deps.db
      .update(rooms)
      .set({ artifactLeaseUntil: until })
      .where(
        and(eq(rooms.id, roomId), ne(rooms.status, 'closed'), lt(rooms.artifactLeaseUntil, until)),
      )
    this.#retryAt.delete(roomId)
    return true
  }

  #retryLater(roomId: string) {
    this.#retryAt.set(roomId, this.deps.clock().getTime() + ARTIFACT_LEASE_RETRY_MS)
  }

  #forgetExpired(now: number) {
    for (const [roomId, at] of this.#retryAt) if (at <= now) this.#retryAt.delete(roomId)
  }
}
