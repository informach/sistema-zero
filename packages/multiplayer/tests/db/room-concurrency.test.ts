import { afterEach, expect, test } from 'bun:test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  key,
  publicationBinding,
  RegisteredPublications,
  refusalCode,
  roomService,
  teamActor,
} from '../helpers/room-service'

const rigs: MultiplayerRig[] = []
async function rig(options: { isolatedDatabase?: boolean } = {}) {
  const created = await createMultiplayerRig(options)
  rigs.push(created)
  return created
}
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((r) => r.dispose()))
})

async function occupiedSlots(r: MultiplayerRig, author: string) {
  const rows = await r.db.sql<
    { count: number }[]
  >`select count(*)::integer as count from multiplayer.author_room_slots where profile_id=${author} and room_id is not null`
  return rows[0]!.count
}

test('vinte criações concorrentes de anfitriões distintos, por duas conexões, ocupam só três salas do autor', async () => {
  const [a, b] = [await rig(), await rig()]
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding())
  const services = [roomService(a, { publications }), roomService(b, { publications })]
  const results = await Promise.allSettled(
    Array.from({ length: 20 }, (_, n) =>
      services[n % 2]!.create(teamActor(), {
        publicationId: binding.publicationId,
        idempotencyKey: key(),
      }),
    ),
  )
  const created = results.filter((r) => r.status === 'fulfilled')
  const refused = results.filter((r) => r.status === 'rejected')
  expect(created).toHaveLength(3)
  expect(refused.every((r) => r.reason?.code === 'AUTHOR_ROOM_LIMIT')).toBe(true)
  expect(await occupiedSlots(a, binding.profileId)).toBe(3)
}, 30_000)

test('um anfitrião não abre duas salas, nem de autores diferentes', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const first = publications.register(publicationBinding())
  const second = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  const host = teamActor()
  await rooms.create(host, { publicationId: first.publicationId, idempotencyKey: key() })
  expect(
    await refusalCode(
      rooms.create(host, { publicationId: second.publicationId, idempotencyKey: key() }),
    ),
  ).toBe('HOST_ROOM_LIMIT')
  expect(await occupiedSlots(r, second.profileId)).toBe(0)
})

test('o reenvio do mesmo pedido devolve a mesma sala; a mesma chave com outro pedido é recusada', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding())
  const other = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  const host = teamActor()
  const idempotencyKey = key()
  const [one, two] = await Promise.all([
    rooms.create(host, { publicationId: binding.publicationId, idempotencyKey }),
    rooms.create(host, { publicationId: binding.publicationId, idempotencyKey }),
  ])
  expect(two.roomId).toBe(one.roomId)
  expect(await occupiedSlots(r, binding.profileId)).toBe(1)
  expect(
    await refusalCode(rooms.create(host, { publicationId: other.publicationId, idempotencyKey })),
  ).toBe('RULES_INVALID')
})

test('só a revisão ativa abre sala, e sem fonte de publicação nenhuma sala abre', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding({ revision: 'r2' }))
  const rooms = roomService(r, { publications })
  expect(
    await refusalCode(
      rooms.create(teamActor(), {
        publicationId: binding.publicationId,
        revision: 'r1',
        idempotencyKey: key(),
      }),
    ),
  ).toBe('PROTOCOL_MISMATCH')
  const closed = roomService(r)
  expect(
    await refusalCode(
      closed.create(teamActor(), { publicationId: binding.publicationId, idempotencyKey: key() }),
    ),
  ).toBe('PUBLICATION_HIDDEN')
})

test('quem não é da equipe não abre sala nem entra; sessão em nome de outro também não', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  for (const role of ['member', 'parent', 'teacher'])
    expect(
      await refusalCode(
        rooms.create(teamActor(role), {
          publicationId: binding.publicationId,
          idempotencyKey: key(),
        }),
      ),
    ).toBe('HOSTING_UNAVAILABLE')
  const delegated = { ...teamActor(), delegatedSession: true }
  expect(
    await refusalCode(
      rooms.create(delegated, { publicationId: binding.publicationId, idempotencyKey: key() }),
    ),
  ).toBe('HOSTING_UNAVAILABLE')
  const room = await rooms.create(teamActor(), {
    publicationId: binding.publicationId,
    idempotencyKey: key(),
  })
  expect(
    await refusalCode(
      rooms.reserveSeat(teamActor('member'), { roomId: room.roomId, generation: room.generation }),
    ),
  ).toBe('SPACE_FORBIDDEN')
  expect(await occupiedSlots(r, binding.profileId)).toBe(1)
})

test('cinco entradas concorrentes ocupam os quatro lugares; o quinto recebe a recusa de lotação', async () => {
  const [a, b] = [await rig(), await rig()]
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding())
  const services = [roomService(a, { publications }), roomService(b, { publications })]
  const room = await services[0]!.create(teamActor(), {
    publicationId: binding.publicationId,
    idempotencyKey: key(),
  })
  const results = await Promise.allSettled(
    Array.from({ length: 5 }, (_, n) =>
      services[n % 2]!.reserveSeat(teamActor(), {
        roomId: room.roomId,
        generation: room.generation,
      }),
    ),
  )
  const seats = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  const refused = results.flatMap((r) => (r.status === 'rejected' ? [r.reason] : []))
  expect(seats.map((s) => s.playerSlot).sort()).toEqual([1, 2, 3, 4])
  expect(refused.map((e) => e.code)).toEqual(['PLAYER_LIMIT'])
  const active = await a.db.sql<
    { count: number }[]
  >`select count(*)::integer as count from multiplayer.room_participants where room_id=${room.roomId} and status<>'left'`
  expect(active[0]!.count).toBe(4)
}, 30_000)

test('quem volta conserva o lugar; a reserva vencida libera o lugar para outra pessoa', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  r.clock.set('2026-12-07T12:00:00.000Z')
  const room = await rooms.create(teamActor(), {
    publicationId: binding.publicationId,
    idempotencyKey: key(),
  })
  const players = Array.from({ length: 4 }, () => teamActor())
  const seats = []
  for (const player of players)
    seats.push(
      await rooms.reserveSeat(player, { roomId: room.roomId, generation: room.generation }),
    )
  const again = await rooms.reserveSeat(players[2]!, {
    roomId: room.roomId,
    generation: room.generation,
  })
  expect(again.playerSlot).toBe(seats[2]!.playerSlot)
  expect(again.reservationId).not.toBe(seats[2]!.reservationId)
  const fifth = teamActor()
  expect(
    await refusalCode(
      rooms.reserveSeat(fifth, { roomId: room.roomId, generation: room.generation }),
    ),
  ).toBe('PLAYER_LIMIT')
  // Ninguém conectou: as reservas vencem em 30 s, mas a sala só reservada também vence junto.
  // Aqui a sala precisa continuar aberta, então o relógio anda menos que a reserva da sala.
  await r.db
    .sql`update multiplayer.room_participants set reservation_until = ${new Date('2026-12-07T12:00:05.000Z')} where room_id=${room.roomId} and profile_id=${players[0]!.subjectId}`
  r.clock.set('2026-12-07T12:00:06.000Z')
  const taken = await rooms.reserveSeat(fifth, {
    roomId: room.roomId,
    generation: room.generation,
  })
  expect(taken.playerSlot).toBe(seats[0]!.playerSlot)
  const epochs = await r.db.sql<
    { seat_epoch: number }[]
  >`select seat_epoch from multiplayer.room_seats where room_id=${room.roomId} and slot=${taken.playerSlot}`
  expect(Number(epochs[0]!.seat_epoch)).toBe(2)
})

test('geração antiga e sala inexistente são recusadas sem ocupar lugar', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  const room = await rooms.create(teamActor(), {
    publicationId: binding.publicationId,
    idempotencyKey: key(),
  })
  expect(
    await refusalCode(
      rooms.reserveSeat(teamActor(), { roomId: room.roomId, generation: room.generation + 1 }),
    ),
  ).toBe('STALE_GENERATION')
  expect(
    await refusalCode(
      rooms.reserveSeat(teamActor(), { roomId: crypto.randomUUID(), generation: 1 }),
    ),
  ).toBe('INVITE_INVALID')
  const seats = await r.db.sql<
    { count: number }[]
  >`select count(*)::integer as count from multiplayer.room_participants where room_id=${room.roomId}`
  expect(seats[0]!.count).toBe(0)
})

test('sala reservada sem processo dono vence, devolve o slot do autor e a vaga do anfitrião', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  r.clock.set('2026-12-07T12:00:00.000Z')
  const hosts = [teamActor(), teamActor(), teamActor()]
  const created = []
  for (const host of hosts)
    created.push(
      await rooms.create(host, { publicationId: binding.publicationId, idempotencyKey: key() }),
    )
  expect(
    await refusalCode(
      rooms.create(teamActor(), { publicationId: binding.publicationId, idempotencyKey: key() }),
    ),
  ).toBe('AUTHOR_ROOM_LIMIT')
  r.clock.set('2026-12-07T12:00:31.000Z')
  expect(
    await refusalCode(
      rooms.reserveSeat(teamActor(), {
        roomId: created[0]!.roomId,
        generation: created[0]!.generation,
      }),
    ),
  ).toBe('STALE_GENERATION')
  // A criação seguinte do mesmo autor fecha as abandonadas antes de pedir um slot.
  const next = await rooms.create(teamActor(), {
    publicationId: binding.publicationId,
    idempotencyKey: key(),
  })
  expect(next.authorSlot).toBeGreaterThanOrEqual(1)
  expect(await occupiedSlots(r, binding.profileId)).toBe(1)
  // O anfitrião da sala vencida pode abrir outra.
  const again = await rooms.create(hosts[0]!, {
    publicationId: binding.publicationId,
    idempotencyKey: key(),
  })
  expect(again.roomId).not.toBe(created[0]!.roomId)
  const reasons = await r.db.sql<
    { close_reason: string }[]
  >`select close_reason from multiplayer.rooms where author_profile_id=${binding.profileId} and status='closed' order by close_reason`
  expect(reasons.map((row) => row.close_reason)).toEqual([
    'reservation-expired',
    'reservation-expired',
    'reservation-expired',
  ])
})

test('a varredura fecha a sala abandonada de qualquer autor e libera o anfitrião', async () => {
  // Banco próprio: a varredura olha todas as salas, e as dos outros casos não podem contar aqui.
  const r = await rig({ isolatedDatabase: true })
  const publications = new RegisteredPublications()
  const first = publications.register(publicationBinding())
  const second = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  const host = teamActor()
  r.clock.set('2026-12-07T12:00:00.000Z')
  await rooms.create(host, { publicationId: first.publicationId, idempotencyKey: key() })
  r.clock.set('2026-12-07T12:00:31.000Z')
  // O autor da sala vencida não voltou: o anfitrião continua preso até a varredura.
  expect(
    await refusalCode(
      rooms.create(host, { publicationId: second.publicationId, idempotencyKey: key() }),
    ),
  ).toBe('HOST_ROOM_LIMIT')
  expect(await rooms.sweepAbandoned()).toBe(1)
  expect(await rooms.sweepAbandoned()).toBe(0)
  await rooms.create(host, { publicationId: second.publicationId, idempotencyKey: key() })
  expect(await occupiedSlots(r, first.profileId)).toBe(0)
})

test('quem hospeda encerra a sala; o encerramento repetido não muda nada e o slot volta', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  const host = teamActor()
  const room = await rooms.create(host, {
    publicationId: binding.publicationId,
    idempotencyKey: key(),
  })
  await rooms.reserveSeat(host, { roomId: room.roomId, generation: room.generation })
  expect(
    await refusalCode(
      rooms.close(teamActor(), { roomId: room.roomId, generation: room.generation }),
    ),
  ).toBe('SPACE_FORBIDDEN')
  expect(await rooms.close(host, { roomId: room.roomId, generation: room.generation })).toEqual({
    closed: true,
  })
  expect(await rooms.close(host, { roomId: room.roomId, generation: room.generation })).toEqual({
    closed: true,
  })
  expect(await occupiedSlots(r, binding.profileId)).toBe(0)
  const active = await r.db.sql<
    { count: number }[]
  >`select count(*)::integer as count from multiplayer.room_participants where room_id=${room.roomId} and status<>'left'`
  expect(active[0]!.count).toBe(0)
  expect(
    await refusalCode(
      rooms.reserveSeat(teamActor(), { roomId: room.roomId, generation: room.generation }),
    ),
  ).toBe('STALE_GENERATION')
})
