import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import { and, eq, gt, inArray, lte, or } from 'drizzle-orm'
import { rooms } from './schema'
import { normalizedUuid, type RoomTransaction } from './transaction'

export class RoomRepository {
  constructor(private readonly context: RoomTransaction) {}
  lock(roomId: string) {
    return this.context.lockRoom(roomId)
  }
  async insert(value: typeof rooms.$inferInsert) {
    const c = this.context
    c.assertHost(value.hostProfileId)
    if (
      normalizedUuid(value.authorProfileId) !== c.scope.authorProfileId ||
      (value.status && value.status !== 'reserved') ||
      value.generation !== 1
    )
      throw new Error('Reserva de sala fora do escopo ou estado inicial.')
    const [room] = await c.db.insert(rooms).values(value).returning()
    if (!room) throw new Error('A reserva da sala não retornou registro.')
    c.rememberInsertedRoom(room.id)
    return room
  }
  async transition(input: {
    roomId: string
    generation: number
    processId: string
    from: typeof rooms.$inferSelect.status
    to: typeof rooms.$inferSelect.status
    now: Date
    closeReason?: RoomCloseReason
    /** O processo dono renova a posse junto com a transição. */
    leaseUntil?: Date
  }) {
    const c = this.context
    c.assertRoom(input.roomId)
    const [room] = await c.db
      .update(rooms)
      .set({
        status: input.to,
        updatedAt: input.now,
        ...(input.leaseUntil ? { leaseUntil: input.leaseUntil } : {}),
        ...(input.to === 'closed' ? { closedAt: input.now, closeReason: input.closeReason } : {}),
      })
      .where(
        and(
          eq(rooms.id, input.roomId),
          eq(rooms.generation, input.generation),
          eq(rooms.processId, input.processId),
          eq(rooms.status, input.from),
        ),
      )
      .returning()
    return room ?? null
  }
  /**
   * O processo dono renova a posse da sala aberta. Sem linha devolvida, a posse acabou (outra
   * geração, outro processo ou sala fechada): quem chamou para de confirmar qualquer coisa.
   */
  async renewLease(input: {
    roomId: string
    generation: number
    processId: string
    now: Date
    leaseUntil: Date
  }) {
    const c = this.context
    c.assertRoom(input.roomId)
    const [room] = await c.db
      .update(rooms)
      .set({ leaseUntil: input.leaseUntil, updatedAt: input.now })
      .where(
        and(
          eq(rooms.id, input.roomId),
          eq(rooms.generation, input.generation),
          eq(rooms.processId, input.processId),
          inArray(rooms.status, ['lobby', 'running']),
        ),
      )
      .returning()
    return room ?? null
  }
  /**
   * O prazo dos direitos renovado pela reconferência (Etapa 5.1), só pela dona atual da sala e
   * nunca para trás de agora. Devolve a sala ou `null` se ela já não é deste processo.
   */
  async extendAccess(input: {
    roomId: string
    generation: number
    processId: string
    now: Date
    accessEnd: Date | null
    recheckAt: Date | null
    rightsEpoch: number
    policyVersion: number
  }) {
    const c = this.context
    c.assertRoom(input.roomId)
    if (input.accessEnd !== null && input.accessEnd.getTime() <= input.now.getTime())
      throw new Error('Prazo dos direitos no passado.')
    const [room] = await c.db
      .update(rooms)
      .set({
        accessEnd: input.accessEnd,
        rightsRecheckAt: input.recheckAt,
        rightsEpoch: input.rightsEpoch,
        policyVersion: input.policyVersion,
        updatedAt: input.now,
      })
      .where(
        and(
          eq(rooms.id, input.roomId),
          eq(rooms.generation, input.generation),
          eq(rooms.processId, input.processId),
          // Durante a retomada o novo dono precisa gravar a prova antes de reabrir.
          or(
            inArray(rooms.status, ['lobby', 'running']),
            and(
              eq(rooms.status, 'recovering'),
              gt(rooms.leaseUntil, input.now),
              gt(rooms.recoveryDeadline, input.now),
            ),
          ),
        ),
      )
      .returning()
    return room ?? null
  }
  async recover(input: {
    roomId: string
    generation: number
    previousProcessId: string
    newProcessId: string
    now: Date
    leaseUntil: Date
  }) {
    const c = this.context
    c.assertRoom(input.roomId)
    if (input.newProcessId === input.previousProcessId || input.leaseUntil <= input.now)
      throw new Error('Fence de recuperação inválido.')
    const [room] = await c.db
      .update(rooms)
      .set({
        status: 'recovering',
        generation: input.generation + 1,
        processId: input.newProcessId,
        leaseUntil: input.leaseUntil,
        updatedAt: input.now,
      })
      .where(
        and(
          eq(rooms.id, input.roomId),
          eq(rooms.generation, input.generation),
          eq(rooms.processId, input.previousProcessId),
          inArray(rooms.status, ['lobby', 'running', 'recovering']),
          lte(rooms.leaseUntil, input.now),
        ),
      )
      .returning()
    return room ?? null
  }
}
