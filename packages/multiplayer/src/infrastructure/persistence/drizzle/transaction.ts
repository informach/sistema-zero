import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { RoomRefusal } from '../../../domain/room-refusal'
import { authorRoomSlots, rooms } from './schema'
import { isSubjectPurgedError } from './subject-fence'

export type MultiplayerDatabase = PostgresJsDatabase<Record<string, never>>
type Transaction = Parameters<Parameters<MultiplayerDatabase['transaction']>[0]>[0]
export interface RoomLockScope {
  /**
   * MP-09 (Passo 2): o tipo do autor, pelo público da sala (`adult` = `adult_account`, `kids` =
   * `learner_profile`). A trava, os slots e a sala são do autor TIPADO: o mesmo UUID nos dois
   * públicos são dois autores, cada um com as suas três salas.
   */
  authorAudience: 'kids' | 'adult'
  authorProfileId: string
  hostProfileIds: readonly string[]
}

/** O escopo do autor de uma sala gravada (o público dela diz o tipo do autor). */
export function roomAuthorScope(
  room: { audience: 'kids' | 'adult'; authorProfileId: string },
  hostProfileIds: readonly string[],
): RoomLockScope {
  return { authorAudience: room.audience, authorProfileId: room.authorProfileId, hostProfileIds }
}
export function normalizedUuid(value: string): string {
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value))
    throw new Error('Identificador de lock inválido.')
  return value.toLowerCase()
}

type ClosedRoomListener = (roomId: string) => void
/** Quem quer saber, depois do commit, das salas que fecharam (por banco: cada app tem o seu). */
const closedRoomListeners = new WeakMap<object, Set<ClosedRoomListener>>()

/**
 * MP-27: avisa, DEPOIS do commit, cada sala com pin de revisão que fechou numa transação de sala
 * (`closeLockedRoom`), para soltar o pin fora da transação. O aviso é só um atalho: a varredura
 * acha as salas fechadas com o pin preso de qualquer jeito. Devolve quem desliga.
 */
export function watchClosedRoomsWithLease(
  db: MultiplayerDatabase,
  listener: ClosedRoomListener,
): () => void {
  const listeners = closedRoomListeners.get(db) ?? new Set<ClosedRoomListener>()
  closedRoomListeners.set(db, listeners)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Internal unit of work, not authorization. Services must prove ownership and rights first. */
export class RoomTransaction {
  private active = true
  private readonly lockedRooms = new Set<string>()
  private lastRoomLock = ''
  /** As salas com pin de revisão fechadas nesta transação (avisadas só depois do commit). */
  readonly closedWithArtifactLease = new Set<string>()
  constructor(
    readonly db: Transaction,
    readonly scope: RoomLockScope,
    readonly slots: readonly (typeof authorRoomSlots.$inferSelect)[],
  ) {}
  assertActive() {
    if (!this.active) throw new Error('A transação de sala já terminou.')
  }
  finish() {
    this.active = false
  }
  assertHost(hostProfileId: string) {
    this.assertActive()
    if (!this.scope.hostProfileIds.includes(normalizedUuid(hostProfileId)))
      throw new Error('Anfitrião fora do escopo de locks.')
  }
  async lockRoom(roomId: string) {
    this.assertActive()
    roomId = normalizedUuid(roomId)
    if (!this.lockedRooms.has(roomId) && roomId < this.lastRoomLock)
      throw new Error('Bloqueie salas distintas em ordem de identificador.')
    const [room] = await this.db
      .select()
      .from(rooms)
      .where(
        and(
          eq(rooms.id, roomId),
          eq(rooms.audience, this.scope.authorAudience),
          eq(rooms.authorProfileId, this.scope.authorProfileId),
          inArray(rooms.hostProfileId, this.scope.hostProfileIds),
        ),
      )
      .for('update')
    if (!room) return null
    if (
      room.authorProfileId !== this.scope.authorProfileId ||
      room.audience !== this.scope.authorAudience
    )
      throw new Error('Autor fora do escopo de locks.')
    this.assertHost(room.hostProfileId)
    this.lockedRooms.add(roomId)
    this.lastRoomLock = roomId > this.lastRoomLock ? roomId : this.lastRoomLock
    return room
  }
  rememberInsertedRoom(roomId: string) {
    this.assertActive()
    this.lockedRooms.add(normalizedUuid(roomId))
  }
  assertRoom(roomId: string) {
    this.assertActive()
    if (!this.lockedRooms.has(normalizedUuid(roomId)))
      throw new Error('A sala precisa ser bloqueada antes da escrita.')
  }
}

export async function withRoomTransaction<T>(
  db: MultiplayerDatabase,
  input: RoomLockScope,
  work: (context: RoomTransaction) => Promise<T>,
): Promise<T> {
  // Snapshot before awaiting. Hash collisions only serialize unrelated owners, never bypass locks.
  if (input.authorAudience !== 'kids' && input.authorAudience !== 'adult')
    throw new Error('Tipo de autor inválido.')
  const scope = Object.freeze({
    authorAudience: input.authorAudience,
    authorProfileId: normalizedUuid(input.authorProfileId),
    hostProfileIds: Object.freeze([...new Set(input.hostProfileIds.map(normalizedUuid))].sort()),
  })
  if (!scope.hostProfileIds.length || scope.hostProfileIds.length > 4)
    throw new Error('Escopo de anfitriões inválido.')
  let closed = new Set<string>()
  const result = await db.transaction(async (transaction) => {
    await transaction.execute(sql`set local lock_timeout='1500ms'`)
    await transaction.execute(sql`set local statement_timeout='5000ms'`)
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`mp.author:${scope.authorAudience}:${scope.authorProfileId}`},0))`,
    )
    for (const host of scope.hostProfileIds)
      await transaction.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`mp.host:${host}`},0))`,
      )
    await transaction
      .insert(authorRoomSlots)
      .values(
        [1, 2, 3].map((slot) => ({
          authorAudience: scope.authorAudience,
          profileId: scope.authorProfileId,
          slot,
        })),
      )
      .onConflictDoNothing()
    const slots = await transaction
      .select()
      .from(authorRoomSlots)
      .where(
        and(
          eq(authorRoomSlots.authorAudience, scope.authorAudience),
          eq(authorRoomSlots.profileId, scope.authorProfileId),
        ),
      )
      .orderBy(asc(authorRoomSlots.slot))
      .for('update')
    if (slots.length !== 3) throw new Error('Registro de slots do autor incompleto.')
    const context = new RoomTransaction(transaction, scope, slots)
    // As salas com pin fechadas aqui; avisadas só se a transação der commit (erro não avisa).
    closed = context.closedWithArtifactLease
    try {
      return await work(context)
    } catch (error) {
      // MP-55: o gatilho recusou quem foi excluído (lápide); para quem pediu, é espaço proibido.
      if (isSubjectPurgedError(error)) throw new RoomRefusal('SPACE_FORBIDDEN')
      throw error
    } finally {
      context.finish()
    }
  })
  const listeners = closedRoomListeners.get(db)
  if (listeners?.size && closed.size)
    for (const roomId of closed)
      for (const listener of listeners)
        try {
          listener(roomId)
        } catch {
          // O aviso nunca desfaz o que já foi gravado; a varredura cobre.
        }
  return result
}
