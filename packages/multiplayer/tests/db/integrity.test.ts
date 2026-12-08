import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig } from '../helpers/rig'
import { roomFixture } from '../helpers/room-fixture'
import { sqlRejection } from '../helpers/sql-error'

dbTest(
  'pedido de ingresso não pode usar convite de outra sala',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const a = roomFixture(),
        b = roomFixture(),
        invitation = randomUUID(),
        sql = rig.db.sql
      await rig.db.insertRoom(a)
      await rig.db.insertRoom(b)
      await sql`insert into multiplayer.room_invitations(id,room_id,token_hash,issuer_profile_id,scope_kind,expires_at) values (${invitation},${a.id},${'c'.repeat(64)},${a.hostProfileId},'closed',now()+interval '1 hour')`
      expect(
        await sqlRejection(
          sql`insert into multiplayer.admission_requests(id,room_id,profile_id,invitation_id,status,expires_at) values (${randomUUID()},${b.id},${randomUUID()},${invitation},'pending',now()+interval '1 hour')`,
        ),
      ).toEqual({ code: '23503', constraint: 'admission_invitation_room_fk' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'revisão, autoria e artefatos são imutáveis e encerramento é terminal',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const roomId = await rig.db.insertRoom(roomFixture()),
        sql = rig.db.sql
      expect(
        await sqlRejection(sql`update multiplayer.rooms set revision='r2' where id=${roomId}`),
      ).toEqual({ code: '23514', constraint: 'room_binding_immutable' })
      expect(
        await sqlRejection(
          sql`update multiplayer.rooms set author_account_id=${randomUUID()} where id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_binding_immutable' })
      expect(
        await sqlRejection(sql`update multiplayer.rooms set status='running' where id=${roomId}`),
      ).toEqual({ code: '23514', constraint: 'room_state_transition' })
      expect(
        await sqlRejection(
          sql`update multiplayer.rooms set status='closed',closed_at=now(),close_reason='' where id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'rooms_closed_shape' })
      await sql`update multiplayer.rooms set status='closed',closed_at=now(),close_reason='test-complete' where id=${roomId}`
      expect(
        await sqlRejection(
          sql`update multiplayer.rooms set status='lobby',closed_at=null,close_reason=null where id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_closed_terminal' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'geração só avança com fence de recuperação e não retrocede',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const roomId = await rig.db.insertRoom(roomFixture({ status: 'lobby' })),
        sql = rig.db.sql,
        newProcess = randomUUID()
      expect(
        await sqlRejection(
          sql`update multiplayer.rooms set process_id=${newProcess} where id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_process_fence' })
      expect(
        await sqlRejection(
          sql`update multiplayer.rooms set generation=2,status='recovering' where id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_generation_fence' })
      await sql`update multiplayer.rooms set generation=2,status='recovering',process_id=${newProcess} where id=${roomId}`
      expect(
        await sqlRejection(sql`update multiplayer.rooms set generation=1 where id=${roomId}`),
      ).toEqual({ code: '23514', constraint: 'room_generation_fence' })
      await sql`update multiplayer.rooms set status='running' where id=${roomId}`
      expect(
        await sqlRejection(
          sql`update multiplayer.rooms set durable_cursor=5,durable_tick=5,checkpoint_cursor=6 where id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'rooms_tick_cursor_range' })
      await sql`update multiplayer.rooms set durable_cursor=5,durable_tick=5,checkpoint_cursor=5 where id=${roomId}`
      expect(
        await sqlRejection(
          sql`update multiplayer.rooms set durable_cursor=4,checkpoint_cursor=4 where id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_durable_monotonic' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'operações são únicas entre gerações e o processo antigo perde escrita durável',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const roomId = await rig.db.insertRoom(roomFixture({ status: 'running' })),
        sql = rig.db.sql,
        profile = randomUUID(),
        operation = randomUUID()
      const command = (generation: number, cursor: number, operationId = operation) =>
        sql`insert into multiplayer.room_commands(room_id,generation,cursor,profile_id,player_slot,seat_epoch,operation_id,tick,payload_hash,private_journal_ref) values (${roomId},${generation},${cursor},${profile},1,1,${operationId},1,${'a'.repeat(64)},'private/fixture')`
      await command(1, 1)
      expect(await sqlRejection(command(1, 2))).toEqual({
        code: '23505',
        constraint: 'room_command_operation_uq',
      })
      await sql`update multiplayer.rooms set status='recovering',generation=2,process_id=${randomUUID()} where id=${roomId}`
      expect(await sqlRejection(command(1, 2, randomUUID()))).toEqual({
        code: '23514',
        constraint: 'room_write_generation_fence',
      })
      expect(await sqlRejection(command(2, 2))).toEqual({
        code: '23505',
        constraint: 'room_command_operation_uq',
      })
      expect(
        await sqlRejection(
          sql`update multiplayer.room_commands set tick=2 where room_id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_journal_append_only' })
      const count = await sql<
        { count: number }[]
      >`select count(*)::integer as count from multiplayer.room_commands where room_id=${roomId}`
      expect(count[0]?.count).toBe(1)
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'chaves idempotentes e tickets de upgrade não são reutilizados',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const sql = rig.db.sql,
        actor = randomUUID(),
        hash = 'a'.repeat(64),
        room = roomFixture()
      await rig.db.insertRoom(room)
      const idempotency = () =>
        sql`insert into multiplayer.idempotency_keys(actor_id,operation,key_hash,payload_hash,status,expires_at) values (${actor},'create-room',${hash},${hash},'pending',now()+interval '1 hour')`
      await idempotency()
      expect(await sqlRejection(idempotency())).toEqual({
        code: '23505',
        constraint: 'idempotency_keys_actor_id_operation_key_hash_pk',
      })
      expect(
        await sqlRejection(
          sql`update multiplayer.idempotency_keys set status='complete' where actor_id=${actor}`,
        ),
      ).toEqual({ code: '23514', constraint: 'idempotency_status_shape' })
      const ticket = () =>
        sql`insert into multiplayer.upgrade_ticket_uses(jti_hash,room_id,generation,profile_id,process_id,consumed_at,expires_at) values (${hash},${room.id},1,${actor},${room.processId},now(),now()+interval '30 seconds')`
      await ticket()
      expect(await sqlRejection(ticket())).toEqual({
        code: '23505',
        constraint: 'upgrade_ticket_uses_pkey',
      })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)
