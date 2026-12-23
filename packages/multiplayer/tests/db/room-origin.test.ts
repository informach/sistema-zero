import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { RoomOriginResolver } from '../../src/domain/ports/room-origin-resolver.port'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig } from '../helpers/rig'
import { roomFixture } from '../helpers/room-fixture'
import {
  key,
  publicationBinding,
  RegisteredPublications,
  refusalCode,
  roomService,
  teamActor,
} from '../helpers/room-service'
import { sqlRejection } from '../helpers/sql-error'

/** A sala do projeto salvo: sem publicação, sem espaço, com o projeto e o hash da cópia selada. */
const savedProjectRoom = (overrides: Parameters<typeof roomFixture>[0] = {}) =>
  roomFixture({
    originKind: 'saved-project',
    projectId: '01JF8ZQ2V3X4Y5Z6A7B8C9D0EF',
    sourceHash: 'e'.repeat(64),
    revision: '7',
    publicationId: null,
    ownershipVersion: null,
    ownershipReceiptHash: null,
    spaceKind: null,
    spaceId: null,
    ...overrides,
  })

dbTest(
  'a origem da sala é um dos dois tipos, com a forma inteira de cada um',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      await rig.db.insertRoom(savedProjectRoom())
      await rig.db.insertRoom(roomFixture({ originKind: 'publication' }))
      for (const broken of [
        // Projeto salvo fingindo publicação.
        savedProjectRoom({ publicationId: randomUUID() }),
        savedProjectRoom({ ownershipVersion: 1 }),
        savedProjectRoom({ spaceKind: 'public' }),
        // Projeto salvo sem o projeto ou sem o hash da cópia.
        savedProjectRoom({ projectId: null }),
        savedProjectRoom({ sourceHash: 'nao-e-hash' }),
        savedProjectRoom({ projectId: '../outro' }),
        // Publicação sem o vínculo dela, ou com campos do projeto salvo.
        roomFixture({ originKind: 'publication', publicationId: null }),
        roomFixture({ originKind: 'publication', projectId: 'p1' }),
        roomFixture({ originKind: 'publication', spaceKind: null }),
      ])
        expect(await sqlRejection(rig.db.insertRoom(broken))).toEqual({
          code: '23514',
          constraint: 'rooms_origin_shape',
        })
      expect(
        await sqlRejection(
          rig.db
            .sql`update multiplayer.rooms set origin_kind='remix' where origin_kind='publication'`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_binding_immutable' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'a origem do projeto salvo é imutável como o vínculo da publicação',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const roomId = await rig.db.insertRoom(savedProjectRoom()),
        sql = rig.db.sql
      for (const change of [
        sql`update multiplayer.rooms set project_id='01JF8ZQ2V3X4Y5Z6A7B8C9D0XX' where id=${roomId}`,
        sql`update multiplayer.rooms set source_hash=${'f'.repeat(64)} where id=${roomId}`,
        sql`update multiplayer.rooms set revision='8' where id=${roomId}`,
      ])
        expect(await sqlRejection(change)).toEqual({
          code: '23514',
          constraint: 'room_binding_immutable',
        })
      expect(
        await sqlRejection(
          sql`update multiplayer.rooms set origin_kind='publication', publication_id=${randomUUID()} where id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_binding_immutable' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'o jogo da sala não sai depois que a reserva ou a volta do lugar venceu, antes da próxima varredura',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const publications = new RegisteredPublications()
      const binding = publications.register(publicationBinding())
      const rooms = roomService(rig, { publications })
      rig.clock.set('2026-12-08T12:00:00.000Z')
      const room = await rooms.create(teamActor(), {
        origin: { kind: 'publication', publicationId: binding.publicationId },
        idempotencyKey: key(),
      })
      // A sala já roda (o processo dono renova a posse); só o lugar vence.
      await rig.db
        .sql`update multiplayer.rooms set status = 'lobby', lease_until = ${'2026-12-08T13:00:00.000Z'}::timestamptz where id = ${room.roomId}`
      const reserved = teamActor()
      const returning = teamActor()
      for (const player of [reserved, returning])
        await rooms.reserveSeat(player, { roomId: room.roomId, generation: room.generation })
      await rig.db
        .sql`update multiplayer.room_participants set status = 'connected', reservation_id = null, reservation_until = null where room_id = ${room.roomId} and profile_id = ${returning.subjectId}`
      await rig.db
        .sql`update multiplayer.room_participants set status = 'reconnecting', reconnect_until = ${'2026-12-08T12:00:20.000Z'}::timestamptz where room_id = ${room.roomId} and profile_id = ${returning.subjectId}`
      for (const player of [reserved, returning])
        expect((await rooms.seatedOrigin(player, room.roomId)).kind).toBe('publication')
      // MP-45: quem tem lugar recebe também a geração da sala (a página confere antes do Python).
      expect((await rooms.seatedRoom(reserved, room.roomId)).generation).toBe(room.generation)
      // Passados os prazos (reserva de 30 s, volta até 12:00:20), ninguém reservou de novo: as
      // linhas ainda não dizem `left`, mas o lugar já não é de ninguém.
      rig.clock.set('2026-12-08T12:00:31.000Z')
      for (const player of [reserved, returning])
        expect(await refusalCode(rooms.seatedOrigin(player, room.roomId))).toBe('SPACE_FORBIDDEN')
      expect(await refusalCode(rooms.seatedRoom(reserved, room.roomId))).toBe('SPACE_FORBIDDEN')
      const rows = await rig.db.sql<
        { status: string }[]
      >`select status from multiplayer.room_participants where room_id = ${room.roomId} order by status`
      expect(rows.map((row) => row.status)).toEqual(['reconnecting', 'reserved'])
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

/** A fonte de publicação de teste, com a reserva do espaço contada (como a do projeto salvo). */
function holding(publications: RegisteredPublications) {
  const holds: { committed: number; released: number }[] = []
  const resolver: RoomOriginResolver = {
    async resolve(input) {
      const result = await publications.resolve(input)
      if (!result.ok) return result
      const hold = { committed: 0, released: 0 }
      holds.push(hold)
      let settled = false
      return {
        ok: true,
        room: {
          ...result.room,
          hold: {
            commit() {
              if (settled) return
              settled = true
              hold.committed++
            },
            release() {
              if (settled) return
              settled = true
              hold.released++
            },
          },
        },
      }
    },
  }
  return { resolver, holds }
}

dbTest(
  'a reserva da origem só fica quando a sala nasce; recusa, desistência e repetição não guardam outra',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const publications = new RegisteredPublications()
      const binding = publications.register(publicationBinding())
      const origin = { kind: 'publication', publicationId: binding.publicationId }
      const { resolver, holds } = holding(publications)
      const rooms = roomService(rig, { publications: resolver })
      const host = teamActor()
      const idempotencyKey = key()
      const room = await rooms.create(host, { origin, idempotencyKey })
      // A repetição com a mesma chave devolve a mesma sala e confirma a mesma origem.
      expect((await rooms.create(host, { origin, idempotencyKey })).roomId).toBe(room.roomId)
      // Outra sala do mesmo anfitrião: recusada, a reserva é solta.
      expect(await refusalCode(rooms.create(host, { origin, idempotencyKey: key() }))).toBe(
        'HOST_ROOM_LIMIT',
      )
      // Quem pediu desistiu antes da transação: nenhuma sala, nenhuma vaga, reserva solta.
      const gone = new AbortController()
      gone.abort()
      const other = teamActor()
      expect(
        await refusalCode(
          rooms.create(other, { origin, idempotencyKey: key() }, { signal: gone.signal }),
        ),
      ).toBe('SERVICE_UNAVAILABLE')
      expect(holds).toEqual([
        { committed: 1, released: 0 },
        { committed: 1, released: 0 },
        { committed: 0, released: 1 },
        { committed: 0, released: 1 },
      ])
      const leases = await rig.db.sql<
        { count: number }[]
      >`select count(*)::integer as count from multiplayer.host_room_leases where host_profile_id = ${other.subjectId}`
      expect(leases[0]?.count).toBe(0)
      // Com o sinal ainda vivo, a mesma pessoa abre a sala normalmente.
      const alive = new AbortController()
      const opened = await rooms.create(
        other,
        { origin, idempotencyKey: key() },
        { signal: alive.signal },
      )
      expect(opened.status).toBe('reserved')
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)
