import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { EventRepository } from '../../src/infrastructure/persistence/drizzle/event.repository'
import { RoomRepository } from '../../src/infrastructure/persistence/drizzle/room.repository'
import { SlotRepository } from '../../src/infrastructure/persistence/drizzle/slot.repository'
import { withRoomTransaction } from '../../src/infrastructure/persistence/drizzle/transaction'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig } from '../helpers/rig'
import { roomFixture } from '../helpers/room-fixture'
import { sqlRejection } from '../helpers/sql-error'

dbTest(
  'vinte reservas SQL por duas conexões independentes ocupam somente três slots',
  async () => {
    const rigs = await Promise.all([createMultiplayerRig(), createMultiplayerRig()]),
      author = randomUUID()
    try {
      const results = await Promise.all(
        Array.from({ length: 20 }, (_, n) => {
          const rig = rigs[n % 2]!,
            host = randomUUID()
          return withRoomTransaction(
            rig.db.orm,
            {
              authorAudience: 'kids',
              authorProfileId: n % 2 ? author.toUpperCase() : author,
              hostProfileIds: [host],
            },
            async (context) => {
              const slots = new SlotRepository(context),
                slot = await slots.available()
              if (!slot) return null
              const room = await new RoomRepository(context).insert(
                roomFixture({
                  authorProfileId: author,
                  authorSlot: slot.slot,
                  hostProfileId: host,
                }),
              )
              await slots.occupy({
                slot: slot.slot,
                roomId: room.id,
                generation: room.generation,
                hostProfileId: host,
                leaseUntil: room.leaseUntil,
              })
              return room.id
            },
          )
        }),
      )
      expect(results.filter(Boolean)).toHaveLength(3)
      const rows = await rigs[0]!.db.sql<
        { count: number }[]
      >`select count(*)::integer as count from multiplayer.author_room_slots where profile_id=${author} and room_id is not null`
      expect(rows[0]?.count).toBe(3)
      expect(new Set(results.filter(Boolean)).size).toBe(3)
    } finally {
      await Promise.all(rigs.map((r) => r.dispose()))
    }
  },
  30_000,
)

dbTest(
  'a falha do anfitrião único desfaz sala, slot, evento e outbox juntos',
  async () => {
    const rig = await createMultiplayerRig(),
      host = randomUUID(),
      author1 = randomUUID(),
      author2 = randomUUID()
    let failedEventId = ''
    const reserve = (author: string) =>
      withRoomTransaction(
        rig.db.orm,
        { authorAudience: 'kids', authorProfileId: author, hostProfileIds: [host] },
        async (context) => {
          const slot = await new SlotRepository(context).available()
          if (!slot) throw new Error('A fixture precisa de slot livre.')
          const room = await new RoomRepository(context).insert(
            roomFixture({ authorProfileId: author, authorSlot: slot.slot, hostProfileId: host }),
          )
          const id = randomUUID()
          if (author === author2) failedEventId = id
          await new EventRepository(context).append(
            {
              id,
              roomId: room.id,
              generation: 1,
              kind: 'room-reserved',
              correlationId: randomUUID(),
            },
            {
              eventId: id,
              aggregateId: room.id,
              aggregateVersion: 1,
              kind: 'room-reserved',
              privatePayloadRef: 'private/test',
              payloadHash: 'a'.repeat(64),
              availableAt: new Date(),
            },
          )
          await new SlotRepository(context).occupy({
            slot: slot.slot,
            roomId: room.id,
            generation: 1,
            hostProfileId: host,
            leaseUntil: room.leaseUntil,
          })
          return room.id
        },
      )
    try {
      await reserve(author1)
      expect(await sqlRejection(reserve(author2))).toEqual({
        code: '23505',
        constraint: 'host_room_leases_pkey',
      })
      const counts = await rig.db.sql<
        { rooms: number; slots: number; events: number; outbox: number }[]
      >`select
    (select count(*)::integer from multiplayer.rooms where author_profile_id=${author2}) as rooms,
    (select count(*)::integer from multiplayer.author_room_slots where profile_id=${author2}) as slots,
    (select count(*)::integer from multiplayer.room_events where id=${failedEventId}) as events,
    (select count(*)::integer from multiplayer.outbox where event_id=${failedEventId}) as outbox`
      expect(counts[0]).toEqual({ rooms: 0, slots: 0, events: 0, outbox: 0 })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'lease vencida conserva slot e somente encerramento com geração correta libera',
  async () => {
    const rig = await createMultiplayerRig(),
      author = randomUUID(),
      host = randomUUID(),
      now = new Date()
    try {
      const room = await withRoomTransaction(
        rig.db.orm,
        { authorAudience: 'kids', authorProfileId: author, hostProfileIds: [host] },
        async (context) => {
          const slot = await new SlotRepository(context).available()
          const room = await new RoomRepository(context).insert(
            roomFixture({
              authorProfileId: author,
              authorSlot: slot!.slot,
              hostProfileId: host,
              leaseUntil: new Date(now.getTime() - 1000),
            }),
          )
          await new SlotRepository(context).occupy({
            slot: slot!.slot,
            roomId: room.id,
            generation: 1,
            hostProfileId: host,
            leaseUntil: room.leaseUntil,
          })
          return room
        },
      )
      await withRoomTransaction(
        rig.db.orm,
        { authorAudience: 'kids', authorProfileId: author, hostProfileIds: [host] },
        async (context) => {
          const slots = new SlotRepository(context),
            repo = new RoomRepository(context)
          expect((await slots.available())?.slot).toBe(2)
          expect(await slots.releaseClosed(room.id, 1)).toBe(false)
          await repo.transition({
            roomId: room.id,
            generation: 1,
            processId: room.processId,
            from: 'reserved',
            to: 'closed',
            now,
            closeReason: 'reservation-expired',
          })
          expect(await slots.releaseClosed(room.id, 2)).toBe(false)
          expect(await slots.releaseClosed(room.id, 1)).toBe(true)
          expect((await slots.available())?.slot).toBe(1)
        },
      )
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)
