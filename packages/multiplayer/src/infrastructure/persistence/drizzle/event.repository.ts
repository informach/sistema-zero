import { outbox, roomEvents } from './schema'
import type { RoomTransaction } from './transaction'

export class EventRepository {
  constructor(private readonly context: RoomTransaction) {}
  async append(event: typeof roomEvents.$inferInsert, delivery?: typeof outbox.$inferInsert) {
    this.context.assertRoom(event.roomId)
    if (delivery && (delivery.aggregateId !== event.roomId || delivery.eventId !== event.id))
      throw new Error('Evento e outbox precisam compartilhar identidade e agregado.')
    await this.context.db.insert(roomEvents).values(event)
    if (delivery) {
      await this.context.db.insert(outbox).values(delivery)
    }
  }
}
