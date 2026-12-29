import { and, asc, eq, isNull } from 'drizzle-orm'
import { authorRoomSlots, hostRoomLeases } from './schema'
import type { RoomTransaction } from './transaction'

export class SlotRepository {
  constructor(private readonly context: RoomTransaction) {}
  async available() {
    this.context.assertActive()
    // A lease expiring never makes an occupied slot free. Recovery/closure must fence it first.
    const [slot] = await this.context.db
      .select()
      .from(authorRoomSlots)
      .where(
        and(
          eq(authorRoomSlots.authorAudience, this.context.scope.authorAudience),
          eq(authorRoomSlots.profileId, this.context.scope.authorProfileId),
          isNull(authorRoomSlots.roomId),
        ),
      )
      .orderBy(asc(authorRoomSlots.slot))
      .limit(1)
      .for('update')
    return slot ?? null
  }
  async occupy(input: {
    slot: number
    roomId: string
    generation: number
    hostProfileId: string
    leaseUntil: Date
  }) {
    const c = this.context
    c.assertRoom(input.roomId)
    c.assertHost(input.hostProfileId)
    const [slot] = await c.db
      .update(authorRoomSlots)
      .set({ roomId: input.roomId, generation: input.generation, leaseUntil: input.leaseUntil })
      .where(
        and(
          eq(authorRoomSlots.authorAudience, c.scope.authorAudience),
          eq(authorRoomSlots.profileId, c.scope.authorProfileId),
          eq(authorRoomSlots.slot, input.slot),
          isNull(authorRoomSlots.roomId),
        ),
      )
      .returning()
    if (!slot) throw new Error('O slot do autor não está disponível.')
    await c.db.insert(hostRoomLeases).values({
      hostProfileId: input.hostProfileId,
      roomId: input.roomId,
      generation: input.generation,
      leaseUntil: input.leaseUntil,
    })
    return slot
  }
  async releaseClosed(roomId: string, generation: number) {
    const c = this.context,
      room = await c.lockRoom(roomId)
    if (room?.status !== 'closed' || room.generation !== generation) return false
    await c.db
      .delete(hostRoomLeases)
      .where(and(eq(hostRoomLeases.roomId, roomId), eq(hostRoomLeases.generation, generation)))
    const rows = await c.db
      .update(authorRoomSlots)
      .set({ roomId: null, leaseUntil: null })
      .where(
        and(
          eq(authorRoomSlots.authorAudience, c.scope.authorAudience),
          eq(authorRoomSlots.profileId, c.scope.authorProfileId),
          eq(authorRoomSlots.roomId, roomId),
          eq(authorRoomSlots.generation, generation),
        ),
      )
      .returning()
    return rows.length === 1
  }
}
