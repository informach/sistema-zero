import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig } from '../helpers/rig'
import { roomFixture } from '../helpers/room-fixture'
import { sqlRejection } from '../helpers/sql-error'

dbTest(
  'o banco limita o autor a três slots, inclusive com SQL direto',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      for (const slot of [1, 2, 3])
        await rig.db.insertAuthorSlot({ profileId: rig.authorProfileId, slot })
      let rejection: postgres.PostgresError | undefined
      try {
        await rig.db.insertAuthorSlot({ profileId: rig.authorProfileId, slot: 4 })
      } catch (error) {
        if (!(error instanceof postgres.PostgresError)) throw error
        rejection = error
      }
      expect(rejection?.code).toBe('23514')
      expect(rejection?.constraint_name).toBe('author_room_slot_range')
      expect(await rig.db.countAuthorSlots(rig.authorProfileId)).toBe(3)
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'MP-09: a cota é do autor tipado; o mesmo UUID adulto e infantil não dividem slots nem salas',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const subject = randomUUID()
      for (const audience of ['adult', 'kids'] as const)
        for (const slot of [1, 2, 3])
          await rig.db.insertAuthorSlot({ profileId: subject, slot, audience })
      expect(await rig.db.countAuthorSlots(subject)).toBe(6)
      // Sala adulta e sala infantil no mesmo slot do mesmo UUID: autores diferentes.
      const adult = roomFixture({
        authorAccountId: subject,
        authorProfileId: subject,
        authorSlot: 1,
        audience: 'adult',
      })
      const child = roomFixture({ authorProfileId: subject, authorSlot: 1 })
      await rig.db.insertRoom(adult)
      await rig.db.insertRoom(child)
      expect(
        await sqlRejection(
          rig.db.insertRoom(roomFixture({ authorProfileId: subject, authorSlot: 1 })),
        ),
      ).toEqual({ code: '23505', constraint: 'rooms_active_author_slot_uq' })
      // O slot de um tipo nunca prende a sala do outro.
      expect(
        await sqlRejection(
          rig.db
            .sql`update multiplayer.author_room_slots set room_id=${child.id},generation=1,lease_until=now()+interval '1 minute' where author_audience='adult' and profile_id=${subject} and slot=1`,
        ),
      ).toEqual({ code: '23503', constraint: 'author_room_slot_binding_fk' })
      expect(
        await sqlRejection(
          rig.db
            .sql`insert into multiplayer.author_room_slots(author_audience,profile_id,slot) values ('team',${subject},1)`,
        ),
      ).toEqual({ code: '23514', constraint: 'author_room_slot_audience_allowed' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'salas ativas também têm a cota final no banco, sem depender do registro de slots',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      for (const authorSlot of [1, 2, 3])
        await rig.db.insertRoom(roomFixture({ authorProfileId: rig.authorProfileId, authorSlot }))
      expect(
        await sqlRejection(
          rig.db.insertRoom(roomFixture({ authorProfileId: rig.authorProfileId, authorSlot: 1 })),
        ),
      ).toEqual({ code: '23505', constraint: 'rooms_active_author_slot_uq' })
      expect(
        await sqlRejection(
          rig.db.insertRoom(roomFixture({ authorProfileId: rig.authorProfileId, authorSlot: 4 })),
        ),
      ).toEqual({ code: '23514', constraint: 'rooms_author_slot_range' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'reconexão reserva a vaga e a nova ocupação não altera a época histórica',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const roomId = await rig.db.insertRoom(roomFixture()),
        p1 = randomUUID(),
        p2 = randomUUID()
      const sql = rig.db.sql
      await sql`insert into multiplayer.room_seats(room_id,slot,seat_epoch) values (${roomId},1,1)`
      await sql`insert into multiplayer.room_participants(room_id,profile_id,slot,seat_epoch,reserved_seat_epoch,status,joined_at) values (${roomId},${p1},1,1,1,'connected',now())`
      await sql`update multiplayer.room_participants set status='reconnecting',reconnect_until=now()+interval '60 seconds' where room_id=${roomId} and profile_id=${p1}`
      expect(
        await sqlRejection(
          sql`insert into multiplayer.room_participants(room_id,profile_id,slot,seat_epoch,reserved_seat_epoch,status,joined_at) values (${roomId},${p2},1,1,1,'connected',now())`,
        ),
      ).toEqual({ code: '23505', constraint: 'room_participant_active_slot_uq' })
      await sql`update multiplayer.room_participants set status='left',reserved_seat_epoch=null,reconnect_until=null,left_at=now() where room_id=${roomId} and profile_id=${p1}`
      await sql`update multiplayer.room_seats set seat_epoch=2 where room_id=${roomId} and slot=1`
      await sql`insert into multiplayer.room_participants(room_id,profile_id,slot,seat_epoch,reserved_seat_epoch,status,joined_at) values (${roomId},${p2},1,2,2,'connected',now())`
      const rows = await sql<
        { profile_id: string; seat_epoch: string }[]
      >`select profile_id,seat_epoch from multiplayer.room_participants where room_id=${roomId}`
      expect(rows.find((r) => r.profile_id === p1)?.seat_epoch).toBe('1')
      expect(rows.find((r) => r.profile_id === p2)?.seat_epoch).toBe('2')
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'o banco aceita os 32 bits de época e recusa a quinta vaga e um vínculo ativo sem época',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const roomId = await rig.db.insertRoom(roomFixture()),
        sql = rig.db.sql
      await sql`insert into multiplayer.room_seats(room_id,slot,seat_epoch) values (${roomId},4,4294967295)`
      expect(
        await sqlRejection(
          sql`insert into multiplayer.room_seats(room_id,slot,seat_epoch) values (${roomId},5,1)`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_seat_slot_range' })
      expect(
        await sqlRejection(
          sql`insert into multiplayer.room_participants(room_id,profile_id,slot,seat_epoch,status,joined_at) values (${roomId},${randomUUID()},4,4294967295,'connected',now())`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_participant_epoch_shape' })
      const rows = await sql<
        { seat_epoch: string }[]
      >`select seat_epoch from multiplayer.room_seats where room_id=${roomId}`
      expect(rows[0]?.seat_epoch).toBe('4294967295')
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'um anfitrião não adquire outra sala e recuperação propaga o fence às leases',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const host = randomUUID(),
        a = roomFixture({ hostProfileId: host, status: 'lobby' }),
        b = roomFixture({ hostProfileId: host }),
        sql = rig.db.sql
      await rig.db.insertRoom(a)
      await rig.db.insertRoom(b)
      await sql`insert into multiplayer.host_room_leases(host_profile_id,room_id,generation,lease_until) values (${host},${a.id},1,now()+interval '1 minute')`
      expect(
        await sqlRejection(
          sql`insert into multiplayer.host_room_leases(host_profile_id,room_id,generation,lease_until) values (${host},${b.id},1,now()+interval '1 minute')`,
        ),
      ).toEqual({ code: '23505', constraint: 'host_room_leases_pkey' })
      await sql`insert into multiplayer.author_room_slots(author_audience,profile_id,slot,room_id,generation,lease_until) values ('kids',${a.authorProfileId},1,${a.id},1,now()+interval '1 minute')`
      await sql`update multiplayer.rooms set generation=2,status='recovering',process_id=${randomUUID()} where id=${a.id}`
      const leases = await sql<
        { generation: string }[]
      >`select generation from multiplayer.host_room_leases where room_id=${a.id}`
      const slots = await sql<
        { generation: string }[]
      >`select generation from multiplayer.author_room_slots where room_id=${a.id}`
      expect(leases[0]?.generation).toBe('2')
      expect(slots[0]?.generation).toBe('2')
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'reaplicar migrações preserva dados e um prefixo de journal adulterado é recusado',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      await rig.db.insertAuthorSlot({ profileId: rig.authorProfileId, slot: 1 })
      await rig.db.migrate()
      expect(await rig.db.countAuthorSlots(rig.authorProfileId)).toBe(1)
      const sql = rig.db.sql,
        rows = await sql<
          { id: number; hash: string }[]
        >`select id,hash from drizzle.multiplayer_migrations order by created_at`
      const first = rows[0]!
      try {
        await sql`update drizzle.multiplayer_migrations set hash=${'0'.repeat(64)} where id=${first.id}`
        let rejected = false
        try {
          await rig.db.migrate()
        } catch {
          rejected = true
        }
        expect(rejected).toBe(true)
        expect(await rig.db.countAuthorSlots(rig.authorProfileId)).toBe(1)
      } finally {
        await sql`update drizzle.multiplayer_migrations set hash=${first.hash} where id=${first.id}`
      }
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)
