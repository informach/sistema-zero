import { afterEach, expect } from 'bun:test'
import type { RoomOriginResolver } from '../../src/domain/ports/room-origin-resolver.port'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  key,
  publicationBinding,
  publicationRequest,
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

async function occupiedSlots(r: MultiplayerRig, author: string, audience?: 'kids' | 'adult') {
  const rows = await r.db.sql<
    { count: number }[]
  >`select count(*)::integer as count from multiplayer.author_room_slots where profile_id=${author} and room_id is not null and (${audience ?? null}::text is null or author_audience=${audience ?? null})`
  return rows[0]!.count
}

dbTest(
  'MP-09: o mesmo UUID como conta adulta e como perfil infantil são dois autores, cada um com três salas',
  async () => {
    const r = await rig()
    const publications = new RegisteredPublications()
    const subject = crypto.randomUUID()
    // O adulto: o perfil é a própria conta. A criança: o mesmo UUID, de outra conta.
    const adult = publications.register(
      publicationBinding({ accountId: subject, profileId: subject, audience: 'adult' }),
    )
    const child = publications.register(publicationBinding({ profileId: subject }))
    const rooms = roomService(r, { publications })
    for (const binding of [adult, child, adult, child, adult, child])
      await rooms.create(teamActor(), {
        origin: publicationRequest(binding),
        idempotencyKey: key(),
      })
    for (const binding of [adult, child])
      expect(
        await refusalCode(
          rooms.create(teamActor(), {
            origin: publicationRequest(binding),
            idempotencyKey: key(),
          }),
        ),
      ).toBe('AUTHOR_ROOM_LIMIT')
    expect(await occupiedSlots(r, subject, 'adult')).toBe(3)
    expect(await occupiedSlots(r, subject, 'kids')).toBe(3)
  },
  30_000,
)

dbTest(
  'MP-10: a criança que muda de família conserva as três salas de autora (a cota é do perfil, não da conta)',
  async () => {
    const r = await rig()
    const publications = new RegisteredPublications()
    const profileId = crypto.randomUUID()
    const before = publications.register(
      publicationBinding({ profileId, accountId: crypto.randomUUID() }),
    )
    const rooms = roomService(r, { publications })
    for (let n = 0; n < 3; n++)
      await rooms.create(teamActor(), { origin: publicationRequest(before), idempotencyKey: key() })
    // A mesma criança, agora na conta de outra família: a cota continua a mesma.
    const after = publications.register(
      publicationBinding({ profileId, accountId: crypto.randomUUID() }),
    )
    expect(
      await refusalCode(
        rooms.create(teamActor(), { origin: publicationRequest(after), idempotencyKey: key() }),
      ),
    ).toBe('AUTHOR_ROOM_LIMIT')
    expect(await occupiedSlots(r, profileId, 'kids')).toBe(3)
  },
  30_000,
)

dbTest(
  'vinte criações concorrentes de anfitriões distintos, por duas conexões, ocupam só três salas do autor',
  async () => {
    const [a, b] = [await rig(), await rig()]
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const services = [roomService(a, { publications }), roomService(b, { publications })]
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, (_, n) =>
        services[n % 2]!.create(teamActor(), {
          origin: publicationRequest(binding),
          idempotencyKey: key(),
        }),
      ),
    )
    const created = results.filter((r) => r.status === 'fulfilled')
    const refused = results.filter((r) => r.status === 'rejected')
    expect(created).toHaveLength(3)
    expect(refused.every((r) => r.reason?.code === 'AUTHOR_ROOM_LIMIT')).toBe(true)
    expect(await occupiedSlots(a, binding.profileId)).toBe(3)
  },
  30_000,
)

dbTest('um anfitrião não abre duas salas, nem de autores diferentes', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const first = publications.register(publicationBinding())
  const second = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  const host = teamActor()
  await rooms.create(host, {
    origin: publicationRequest(first),
    idempotencyKey: key(),
  })
  expect(
    await refusalCode(
      rooms.create(host, {
        origin: publicationRequest(second),
        idempotencyKey: key(),
      }),
    ),
  ).toBe('HOST_ROOM_LIMIT')
  expect(await occupiedSlots(r, second.profileId)).toBe(0)
})

dbTest(
  'o reenvio do mesmo pedido devolve a mesma sala; a mesma chave com outro pedido é recusada',
  async () => {
    const r = await rig()
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const other = publications.register(publicationBinding())
    const rooms = roomService(r, { publications })
    const host = teamActor()
    const idempotencyKey = key()
    const [one, two] = await Promise.all([
      rooms.create(host, {
        origin: publicationRequest(binding),
        idempotencyKey,
      }),
      rooms.create(host, {
        origin: publicationRequest(binding),
        idempotencyKey,
      }),
    ])
    expect(two.roomId).toBe(one.roomId)
    expect(await occupiedSlots(r, binding.profileId)).toBe(1)
    expect(
      await refusalCode(
        rooms.create(host, {
          origin: publicationRequest(other),
          idempotencyKey,
        }),
      ),
    ).toBe('RULES_INVALID')
    // A mesma chave pedindo outra revisão é outro pedido, não o reenvio do primeiro. A revisão
    // nova está publicada (é a ativa agora): só a idempotência a recusa, não a conferência da
    // revisão presa.
    publications.register({ ...binding, revision: 'a'.repeat(64) })
    expect(
      await refusalCode(
        rooms.create(host, {
          origin: publicationRequest(binding, { revision: 'a'.repeat(64) }),
          idempotencyKey,
        }),
      ),
    ).toBe('RULES_INVALID')
  },
)

dbTest(
  'MP-17: o reenvio do pedido de r1 depois de publicada a r2 devolve a mesma sala, na r1',
  async () => {
    const r = await rig()
    const r1 = publicationBinding()
    const r2 = { ...r1, revision: 'a'.repeat(64) }
    // Como a fonte de verdade (MP-27): cada pedido resolve a revisão do próprio pin, e a r1 ainda
    // é servida para quem já tem a sala dela.
    const first = new RegisteredPublications()
    first.register(r1)
    const second = new RegisteredPublications()
    second.register(r2)
    const byRevision: RoomOriginResolver = {
      resolve: (input) =>
        ((input.origin as { revision?: string }).revision === r2.revision ? second : first).resolve(
          input,
        ),
    }
    const rooms = roomService(r, { publications: byRevision })
    const host = teamActor()
    const idempotencyKey = key()
    const original = await rooms.create(host, { origin: publicationRequest(r1), idempotencyKey })
    // A r2 foi publicada enquanto a resposta não chegava; a borda repete o MESMO pedido (r1).
    const retried = await rooms.create(host, { origin: publicationRequest(r1), idempotencyKey })
    expect(retried.roomId).toBe(original.roomId)
    expect(await occupiedSlots(r, r1.profileId)).toBe(1)
    const [row] = await r.db.sql<{ revision: string }[]>`
      select revision from multiplayer.rooms where id=${original.roomId}`
    expect(row?.revision).toBe(r1.revision)
  },
)

dbTest(
  'quem já joga e pede o lugar de novo continua jogando, mesmo depois do prazo da reserva',
  async () => {
    const r = await rig()
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const rooms = roomService(r, { publications })
    r.clock.set('2026-12-07T12:00:00.000Z')
    const room = await rooms.create(teamActor(), {
      origin: publicationRequest(binding),
      idempotencyKey: key(),
    })
    const player = teamActor()
    const first = await rooms.reserveSeat(player, {
      roomId: room.roomId,
      generation: room.generation,
    })
    // Estado que o processo dono da sala grava ao aceitar a conexão (lote 6.2): a sala sai de
    // `reserved` com o próprio prazo, e quem conectou deixa a reserva.
    await r.db
      .sql`update multiplayer.rooms set status = 'lobby', lease_until = ${'2026-12-07T13:00:00.000Z'}::timestamptz where id = ${room.roomId}`
    await r.db
      .sql`update multiplayer.room_participants set status = 'connected', reservation_id = null, reservation_until = null where room_id = ${room.roomId} and profile_id = ${player.subjectId}`
    const again = await rooms.reserveSeat(player, {
      roomId: room.roomId,
      generation: room.generation,
    })
    expect(again.playerSlot).toBe(first.playerSlot)
    r.clock.set('2026-12-07T12:01:00.000Z')
    // Outra pessoa entra depois do prazo da reserva de troca de conexão: o jogador não sai.
    await rooms.reserveSeat(teamActor(), { roomId: room.roomId, generation: room.generation })
    const rows = await r.db.sql<
      { status: string; slot: number; reservation_id: string | null }[]
    >`select status, slot, reservation_id from multiplayer.room_participants where room_id = ${room.roomId} and profile_id = ${player.subjectId}`
    expect(rows[0]).toEqual({ status: 'connected', slot: first.playerSlot, reservation_id: null })
  },
)

dbTest('só a revisão ativa abre sala, e sem fonte de publicação nenhuma sala abre', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding({ revision: 'b'.repeat(64) }))
  const rooms = roomService(r, { publications })
  expect(
    await refusalCode(
      rooms.create(teamActor(), {
        origin: publicationRequest(binding, { revision: 'a'.repeat(64) }),
        idempotencyKey: key(),
      }),
    ),
  ).toBe('PROTOCOL_MISMATCH')
  const closed = roomService(r)
  expect(
    await refusalCode(
      closed.create(teamActor(), {
        origin: publicationRequest(binding),
        idempotencyKey: key(),
      }),
    ),
  ).toBe('PUBLICATION_HIDDEN')
})

dbTest(
  'quem não é da equipe não abre sala nem entra; sessão em nome de outro também não',
  async () => {
    const r = await rig()
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const rooms = roomService(r, { publications })
    for (const role of ['member', 'parent', 'teacher'])
      expect(
        await refusalCode(
          rooms.create(teamActor(role), {
            origin: publicationRequest(binding),
            idempotencyKey: key(),
          }),
        ),
      ).toBe('HOSTING_UNAVAILABLE')
    const delegated = { ...teamActor(), delegatedSession: true }
    expect(
      await refusalCode(
        rooms.create(delegated, {
          origin: publicationRequest(binding),
          idempotencyKey: key(),
        }),
      ),
    ).toBe('HOSTING_UNAVAILABLE')
    const room = await rooms.create(teamActor(), {
      origin: publicationRequest(binding),
      idempotencyKey: key(),
    })
    expect(
      await refusalCode(
        rooms.reserveSeat(teamActor('member'), {
          roomId: room.roomId,
          generation: room.generation,
        }),
      ),
    ).toBe('SPACE_FORBIDDEN')
    expect(await occupiedSlots(r, binding.profileId)).toBe(1)
  },
)

dbTest(
  'cinco entradas concorrentes ocupam os quatro lugares; o quinto recebe a recusa de lotação',
  async () => {
    const [a, b] = [await rig(), await rig()]
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const services = [roomService(a, { publications }), roomService(b, { publications })]
    const room = await services[0]!.create(teamActor(), {
      origin: publicationRequest(binding),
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
  },
  30_000,
)

dbTest(
  'quem volta conserva o lugar; a reserva vencida libera o lugar para outra pessoa',
  async () => {
    const r = await rig()
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const rooms = roomService(r, { publications })
    r.clock.set('2026-12-07T12:00:00.000Z')
    const room = await rooms.create(teamActor(), {
      origin: publicationRequest(binding),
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
      .sql`update multiplayer.room_participants set reservation_until = ${'2026-12-07T12:00:05.000Z'}::timestamptz where room_id=${room.roomId} and profile_id=${players[0]!.subjectId}`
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
  },
)

dbTest('geração antiga e sala inexistente são recusadas sem ocupar lugar', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const binding = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  const room = await rooms.create(teamActor(), {
    origin: publicationRequest(binding),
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

dbTest(
  'sala reservada sem processo dono vence, devolve o slot do autor e a vaga do anfitrião',
  async () => {
    const r = await rig()
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const rooms = roomService(r, { publications })
    r.clock.set('2026-12-07T12:00:00.000Z')
    const hosts = [teamActor(), teamActor(), teamActor()]
    const created = []
    for (const host of hosts)
      created.push(
        await rooms.create(host, {
          origin: publicationRequest(binding),
          idempotencyKey: key(),
        }),
      )
    expect(
      await refusalCode(
        rooms.create(teamActor(), {
          origin: publicationRequest(binding),
          idempotencyKey: key(),
        }),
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
      origin: publicationRequest(binding),
      idempotencyKey: key(),
    })
    expect(next.authorSlot).toBeGreaterThanOrEqual(1)
    expect(await occupiedSlots(r, binding.profileId)).toBe(1)
    // O anfitrião da sala vencida pode abrir outra.
    const again = await rooms.create(hosts[0]!, {
      origin: publicationRequest(binding),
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
  },
)

dbTest('o anfitrião preso numa sala vencida de outro autor abre a nova na hora', async () => {
  const r = await rig()
  const publications = new RegisteredPublications()
  const first = publications.register(publicationBinding())
  const second = publications.register(publicationBinding())
  const rooms = roomService(r, { publications })
  const host = teamActor()
  r.clock.set('2026-12-07T12:00:00.000Z')
  const stale = await rooms.create(host, {
    origin: publicationRequest(first),
    idempotencyKey: key(),
  })
  // Antes do prazo, a vaga do anfitrião continua ocupada.
  r.clock.set('2026-12-07T12:00:10.000Z')
  expect(
    await refusalCode(
      rooms.create(host, {
        origin: publicationRequest(second),
        idempotencyKey: key(),
      }),
    ),
  ).toBe('HOST_ROOM_LIMIT')
  r.clock.set('2026-12-07T12:00:31.000Z')
  const fresh = await rooms.create(host, {
    origin: publicationRequest(second),
    idempotencyKey: key(),
  })
  expect(fresh.roomId).not.toBe(stale.roomId)
  expect(await occupiedSlots(r, first.profileId)).toBe(0)
  expect(await occupiedSlots(r, second.profileId)).toBe(1)
})

dbTest(
  'a varredura fecha as salas abandonadas de qualquer autor, e uma falha não para as outras',
  async () => {
    // Banco próprio: a varredura olha todas as salas, e as dos outros casos não podem contar aqui.
    const r = await rig({ isolatedDatabase: true })
    const publications = new RegisteredPublications()
    const first = publications.register(publicationBinding())
    const second = publications.register(publicationBinding())
    const rooms = roomService(r, { publications })
    r.clock.set('2026-12-07T12:00:00.000Z')
    const broken = await rooms.create(teamActor(), {
      origin: publicationRequest(first),
      idempotencyKey: key(),
    })
    await rooms.create(teamActor(), {
      origin: publicationRequest(second),
      idempotencyKey: key(),
    })
    // Inconsistência persistente numa delas: o slot do autor some, e fechar essa sala falha sempre.
    await r.db
      .sql`update multiplayer.author_room_slots set room_id = null, lease_until = null where room_id = ${broken.roomId}`
    r.clock.set('2026-12-07T12:00:31.000Z')
    expect(await rooms.sweepAbandoned()).toEqual({ closed: 1, failed: 1 })
    expect(await occupiedSlots(r, second.profileId)).toBe(0)
    expect(await rooms.sweepAbandoned()).toEqual({ closed: 0, failed: 1 })
  },
)

dbTest(
  'quem hospeda encerra a sala; o encerramento repetido não muda nada e o slot volta',
  async () => {
    const r = await rig()
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const rooms = roomService(r, { publications })
    const host = teamActor()
    const room = await rooms.create(host, {
      origin: publicationRequest(binding),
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
  },
)
