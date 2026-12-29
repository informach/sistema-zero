import { afterEach, expect } from 'bun:test'
import { matchMaker } from '@colyseus/core'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import type { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import { bufferedBytes } from '../../src/infrastructure/colyseus/authoritative-room'
import { dbTest } from '../helpers/db-test'
import { key, publicationRequest } from '../helpers/room-service'
import {
  INTERNAL_TOKEN,
  manifestFor,
  Player,
  post,
  REVOCATION_TOKEN,
  type RoomsHarness,
  startRooms,
  until,
  untilAsync,
  uuidN,
} from '../helpers/rooms-app'

const harnesses: RoomsHarness[] = []
async function rooms(options: Parameters<typeof startRooms>[0] = {}) {
  const harness = await startRooms(options)
  harnesses.push(harness)
  return harness
}
afterEach(async () => {
  for (const harness of harnesses.splice(0)) await harness.dispose()
})

async function openRoom(harness: RoomsHarness, host = new Player(harness)) {
  const manifest = manifestFor(race2d, harness.kernelHash)
  harness.artifacts.register(manifest.rulesHash, race2d)
  const binding = harness.publications.register(manifest)
  const created = await post<{ room: { roomId: string; generation: number } }>(
    harness,
    '/v1/rooms',
    host.actor,
    { origin: publicationRequest(binding) },
    { 'idempotency-key': key() },
  )
  return { host, roomId: created.body.room.roomId, generation: created.body.room.generation }
}

async function startMatch(host: Player, players: Player[]) {
  for (const player of players) player.send(ROOM_CLIENT_MESSAGES.ready)
  await until(() => players.every((p) => p.info?.ready.length === players.length), 'prontos')
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => players.every((p) => p.snapshots.length > 0), 'primeiro estado')
}

async function participant(harness: RoomsHarness, roomId: string, profileId: string) {
  const [row] = await harness.rig.db.sql<
    { status: string; seat_epoch: number }[]
  >`select status, seat_epoch::integer as seat_epoch from multiplayer.room_participants
    where room_id=${roomId} and profile_id=${profileId}`
  return row
}

/** Envolve um método do armazenamento da sala, a partir de um sinal. */
function wrapping(
  method: keyof RoomRuntimeStore,
  behave: (original: (...args: unknown[]) => Promise<unknown>, args: unknown[]) => Promise<unknown>,
) {
  return (store: RoomRuntimeStore): RoomRuntimeStore =>
    new Proxy(store, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver)
        if (property !== method || typeof value !== 'function') return value
        return (...args: unknown[]) => behave((...inner) => value.apply(target, inner), args)
      },
    })
}

dbTest(
  'achado 1: ocupante novo no lugar de quem não voltou não herda o estado privado nem a época',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness)
    const old = new Player(harness)
    for (const player of [host, old]) await player.join(roomId, generation)
    await startMatch(host, [host, old])
    const oldEpoch = old.latest!.privateState.seatEpoch
    await old.room!.leave(false)
    await until(() => old.closedWith !== null, 'queda')
    await untilAsync(
      async () =>
        (await participant(harness, roomId, old.actor.subjectId))?.status === 'reconnecting',
      'queda gravada',
    )
    // O prazo de reconexão vence e outra pessoa pega o lugar antes da varredura.
    harness.rig.clock.set(new Date(Date.now() + limits.reconnectMs + 5_000).toISOString())
    const newcomer = new Player(harness)
    await newcomer.join(roomId, generation)
    expect(newcomer.slot).toBe(old.slot)
    await Bun.sleep(800)
    newcomer.send(ROOM_CLIENT_MESSAGES.command, {
      operationId: uuidN(70),
      expectedRevision: 0,
      action: 'fire',
      entityId: null,
      values: [],
      viewTick: 0,
    })
    await Bun.sleep(800)
    // Nada do antigo chega ao novo, e a ação do novo não vale com a época do antigo.
    expect(newcomer.snapshots.filter((s) => s.privateState.seatEpoch === oldEpoch)).toEqual([])
    const accepted = host.snapshots
      .flatMap((s) => s.outcomes)
      .concat(newcomer.snapshots.flatMap((s) => s.outcomes))
      .filter((o) => o.operationId === uuidN(70) && o.accepted)
    expect(accepted).toEqual([])
    expect(newcomer.refused.some((r) => r.operationId === uuidN(70))).toBe(true)
  },
  60_000,
)

dbTest(
  'achado 5: a mesma reserva pedida várias vezes vira um lugar só, e os outros ainda entram',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness)
    const seat = await host.reserve(roomId, generation)
    const seats = new Set<string>()
    for (let n = 0; n < limits.playersPerRoom * 2 + 1; n++) {
      const connected = await post<{ seat: { sessionId: string } }>(
        harness,
        `/v1/rooms/${roomId}/connect`,
        host.actor,
        { generation, reservationId: seat.body.seat.reservationId },
      )
      expect(connected.status).toBe(201)
      seats.add(connected.body.seat.sessionId)
    }
    expect(seats.size).toBe(1)
    for (const player of [new Player(harness), new Player(harness), new Player(harness)])
      await player.join(roomId, generation)
  },
  60_000,
)

dbTest(
  'achado 6: queda tardia da conexão antiga não marca como caído quem já voltou',
  async () => {
    let releaseDrop: (() => void) | null = null
    let holdDrop = false
    const harness = await rooms({
      wrapRuntimeStore: wrapping('dropped', async (original, args) => {
        if (holdDrop) await new Promise<void>((resolve) => (releaseDrop = resolve))
        return original(...args)
      }),
    })
    const { host, roomId, generation } = await openRoom(harness)
    const two = new Player(harness)
    for (const player of [host, two]) await player.join(roomId, generation)
    await startMatch(host, [host, two])
    holdDrop = true
    await two.room!.leave(false)
    await until(() => releaseDrop !== null, 'queda segurada no banco')
    holdDrop = false
    // A pessoa volta enquanto a gravação da queda da conexão antiga ainda não terminou.
    two.snapshots = []
    const rejoin = two.join(roomId, generation)
    await Bun.sleep(500)
    releaseDrop!()
    await rejoin
    await until(() => two.snapshots.length > 0 && two.info !== null, 'voltou')
    await Bun.sleep(500)
    expect((await participant(harness, roomId, two.actor.subjectId))?.status).toBe('connected')
  },
  60_000,
)

dbTest(
  'achado 9: erro de banco na saída não deixa o lugar conectado sem conexão; a sala tenta de novo',
  async () => {
    let failures = 1
    const harness = await rooms({
      wrapRuntimeStore: wrapping('left', async (original, args) => {
        if (failures-- > 0) throw new Error('banco recusou a conexão')
        return original(...args)
      }),
    })
    const { host, roomId, generation } = await openRoom(harness)
    const two = new Player(harness)
    for (const player of [host, two]) await player.join(roomId, generation)
    await startMatch(host, [host, two])
    two.send(ROOM_CLIENT_MESSAGES.leave)
    await until(() => two.closedWith !== null, 'saída')
    await untilAsync(
      async () => (await participant(harness, roomId, two.actor.subjectId))?.status === 'left',
      'saída gravada depois do erro',
      10_000,
    )
    await until(() => host.info?.players.length === 1, 'fora da partida')
  },
  60_000,
)

dbTest(
  'achado 10: kernel sem capacidade no começo recusa o pedido e a sala continua no lobby',
  async () => {
    // A admissão (MP-54) não deixa abrir mais salas que os lugares do pool; aqui ela acha que cabem
    // duas, como no nó que recebeu salas retomadas além dos lugares, para provar a defesa do começo.
    const harness = await rooms({
      kernel: { maxProcesses: 1, maxRoomsPerProcess: 1 },
      capacityNode: (node) => ({ ...node, roomSlots: 2 }),
    })
    const first = await openRoom(harness)
    const firstGuest = new Player(harness)
    for (const player of [first.host, firstGuest]) await player.join(first.roomId, first.generation)
    await startMatch(first.host, [first.host, firstGuest])
    const second = await openRoom(harness)
    const guest = new Player(harness)
    for (const player of [second.host, guest]) await player.join(second.roomId, second.generation)
    for (const player of [second.host, guest]) player.send(ROOM_CLIENT_MESSAGES.ready)
    await until(() => second.host.info?.ready.length === 2, 'prontos')
    second.host.send(ROOM_CLIENT_MESSAGES.start)
    await until(
      () => second.host.refused.some((r) => r.code === 'CAPACITY_REACHED'),
      'começo recusado por capacidade',
    )
    expect(second.host.closedWith).toBeNull()
    expect(second.host.info?.status).toBe('lobby')
    // A primeira sala termina e libera o processo: a segunda começa.
    await post(harness, `/v1/rooms/${first.roomId}/close`, first.host.actor, {
      generation: first.generation,
    })
    await until(() => harness.app.pool!.stats().rooms === 0, 'processo livre')
    second.host.send(ROOM_CLIENT_MESSAGES.start)
    await until(() => second.host.snapshots.length > 0, 'segunda partida')
  },
  60_000,
)

dbTest(
  'começo com a gravação de "partida rodando" falhando é recusado, sem partida pela metade',
  async () => {
    let failing = true
    const harness = await rooms({
      wrapRuntimeStore: wrapping('markRunning', async (original, args) => {
        if (failing) throw new Error('banco recusou a conexão')
        return original(...args)
      }),
    })
    const { host, roomId, generation } = await openRoom(harness)
    const two = new Player(harness)
    for (const player of [host, two]) await player.join(roomId, generation)
    for (const player of [host, two]) player.send(ROOM_CLIENT_MESSAGES.ready)
    await until(() => host.info?.ready.length === 2, 'prontos')
    host.send(ROOM_CLIENT_MESSAGES.start)
    await until(() => host.refused.some((r) => r.code === 'SERVICE_UNAVAILABLE'), 'recusado')
    await Bun.sleep(300)
    expect(host.snapshots).toEqual([])
    expect(host.info?.status).toBe('lobby')
    failing = false
    host.send(ROOM_CLIENT_MESSAGES.start)
    await until(() => host.snapshots.length > 0, 'partida')
  },
  60_000,
)

dbTest(
  'a fila de envio do socket do Bun é lida de verdade (base do limite de cliente lento)',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness)
    await host.join(roomId, generation)
    await until(() => host.info !== null, 'entrada')
    const room = matchMaker.getLocalRoomById(roomId)
    expect(room).toBeDefined()
    const client = room!.clients[0]!
    const ws = (client as unknown as { ref: { ws: { getBufferedAmount?: unknown } } }).ref.ws
    expect(typeof ws.getBufferedAmount).toBe('function')
    expect(Number.isFinite(bufferedBytes(client))).toBe(true)
  },
  30_000,
)

dbTest(
  'corpo HTTP sem fim: o serviço para de ler no teto e responde',
  async () => {
    const harness = await rooms()
    const actor = new Player(harness).actor
    let sent = 0
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        // Acima do teto da criação (256 KiB, a cópia assinada do projeto salvo), depois para.
        if (sent >= 512 * 1024) return new Promise(() => {})
        sent += 8 * 1024
        controller.enqueue(new Uint8Array(8 * 1024).fill(32))
      },
    })
    const started = performance.now()
    const response = await fetch(`${harness.endpoint}/v1/rooms`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': INTERNAL_TOKEN,
        'x-auth-user-id': actor.subjectId,
        'x-auth-user-role': actor.role,
        'x-auth-user-status': 'active',
        'idempotency-key': key(),
      },
      body,
      duplex: 'half',
      signal: AbortSignal.timeout(5_000),
    } as RequestInit)
    expect(response.status).toBe(422)
    expect(performance.now() - started).toBeLessThan(5_000)
  },
  30_000,
)

async function hostOf(harness: RoomsHarness, roomId: string) {
  const [row] = await harness.rig.db.sql<{ host_profile_id: string }[]>`
    select host_profile_id from multiplayer.rooms where id=${roomId}`
  return row?.host_profile_id
}

dbTest(
  '5.3c: quem hospeda e o próximo saem quase juntos; a vez fica com quem segue na sala',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness)
    const next = new Player(harness)
    const stays = new Player(harness)
    for (const player of [host, next, stays]) await player.join(roomId, generation)
    // Sem esperar uma saída pela outra: o banco ainda vê o próximo conectado durante a troca.
    await Promise.all([host.room!.leave(true), next.room!.leave(true)])
    await untilAsync(
      async () => (await hostOf(harness, roomId)) === stays.actor.subjectId,
      'a vez com quem ficou',
    )
    await Bun.sleep(1_500)
    expect(await hostOf(harness, roomId)).toBe(stays.actor.subjectId)
    expect(stays.closedWith).toBeNull()
  },
  60_000,
)

dbTest(
  '5.3c: falha passageira do banco na troca não fecha a sala; a vez passa na nova tentativa',
  async () => {
    let failures = 1
    const harness = await rooms({
      wrapRuntimeStore: wrapping('transferHost', async (original, args) => {
        if (failures-- > 0) throw new Error('banco fora do ar')
        return original(...args)
      }),
    })
    const { host, roomId, generation } = await openRoom(harness)
    const next = new Player(harness)
    for (const player of [host, next]) await player.join(roomId, generation)
    await host.room!.leave(true)
    await untilAsync(
      async () => (await hostOf(harness, roomId)) === next.actor.subjectId,
      'a vez na nova tentativa',
    )
    expect(failures).toBeLessThan(0)
    expect(next.closedWith).toBeNull()
    // Gente nova segue entrando (a sala nunca ficou sem anfitrião).
    await new Player(harness).join(roomId, generation)
  },
  60_000,
)

dbTest(
  '5.3c: sem ninguém conectado, quem caiu volta no prazo e recebe a vez',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness)
    const dropped = new Player(harness)
    for (const player of [host, dropped]) await player.join(roomId, generation)
    await dropped.room!.leave(false)
    await untilAsync(
      async () =>
        (await participant(harness, roomId, dropped.actor.subjectId))?.status === 'reconnecting',
      'queda gravada',
    )
    await host.room!.leave(true)
    // A sala fica sem anfitrião (ninguém conectado), mas quem caiu ainda tem lugar no jogo.
    await Bun.sleep(1_500)
    expect(await hostOf(harness, roomId)).toBe(host.actor.subjectId)
    await dropped.join(roomId, generation)
    await untilAsync(
      async () => (await hostOf(harness, roomId)) === dropped.actor.subjectId,
      'a vez com quem voltou',
    )
    expect(dropped.closedWith).toBeNull()
  },
  60_000,
)

async function hostlessOf(harness: RoomsHarness, roomId: string) {
  const [row] = await harness.rig.db.sql<{ since: string | null }[]>`
    select hostless_since::text as since from multiplayer.rooms where id=${roomId}`
  return row?.since ?? null
}

dbTest(
  '5.5: sem anfitrião, o banco guarda o estado e a reserva recusa gente nova; quem hospedava volta',
  async () => {
    // A primeira gravação falha (banco fora do ar): a sala tenta de novo, sem fechar.
    let failures = 1
    const harness = await rooms({
      wrapRuntimeStore: wrapping('markHostless', async (original, args) => {
        if (failures-- > 0) throw new Error('banco fora do ar')
        return original(...args)
      }),
    })
    const { host, roomId, generation } = await openRoom(harness)
    const dropped = new Player(harness)
    for (const player of [host, dropped]) await player.join(roomId, generation)
    await dropped.room!.leave(false)
    await untilAsync(
      async () =>
        (await participant(harness, roomId, dropped.actor.subjectId))?.status === 'reconnecting',
      'queda gravada',
    )
    await host.room!.leave(true)
    await untilAsync(async () => (await hostlessOf(harness, roomId)) !== null, 'estado gravado')
    expect(failures).toBeLessThan(0)
    // Gente nova não recebe nem a reserva.
    const newcomer = new Player(harness)
    const refused = await newcomer.reserve(roomId, generation)
    expect(refused.status).toBe(404)
    expect((refused.body as { error?: { code?: string } }).error?.code).toBe('INVITE_INVALID')
    // Quem hospedava volta: a sala tem anfitrião de novo, o banco apaga e gente nova entra.
    await host.join(roomId, generation)
    await untilAsync(async () => (await hostlessOf(harness, roomId)) === null, 'estado apagado')
    expect(await hostOf(harness, roomId)).toBe(host.actor.subjectId)
    await newcomer.join(roomId, generation)
    expect(newcomer.closedWith).toBeNull()
  },
  60_000,
)

dbTest(
  '5.5c: o aviso imediato chega pelo servidor de verdade (a rota está na tabela do roteador)',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness)
    await host.join(roomId, generation)
    const send = (token: string) =>
      fetch(`${harness.endpoint}/internal/v1/revocations`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-multiplayer-revocation-token': token },
        // Pelo perfil de quem tem lugar (a sala é de uma publicação de outra conta neste ensaio).
        body: JSON.stringify({
          accountId: null,
          profileIds: [host.actor.subjectId],
          reason: 'account_status',
        }),
      })
    const ok = await send(REVOCATION_TOKEN)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ rooms: 1 })
    expect((await send(INTERNAL_TOKEN)).status).toBe(401)
    // A sala da equipe (sem prazo nem reconferência) segue aberta: o aviso não tira ninguém.
    await Bun.sleep(1_500)
    expect(host.closedWith).toBeNull()
  },
  60_000,
)

dbTest(
  'MP-54: sem lugar no pool, a sala nova é recusada na criação e a aberta continua jogando',
  async () => {
    const harness = await rooms({ kernel: { maxProcesses: 1, maxRoomsPerProcess: 1 } })
    const first = await openRoom(harness)
    const firstGuest = new Player(harness)
    for (const player of [first.host, firstGuest]) await player.join(first.roomId, first.generation)
    await startMatch(first.host, [first.host, firstGuest])
    const manifest = manifestFor(race2d, harness.kernelHash)
    harness.artifacts.register(manifest.rulesHash, race2d)
    const refused = await fetch(`${harness.endpoint}/v1/rooms`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'idempotency-key': key(),
        'x-internal-token': INTERNAL_TOKEN,
        'x-auth-user-id': new Player(harness).actor.subjectId,
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
      },
      body: JSON.stringify({
        origin: publicationRequest(harness.publications.register(manifest)),
      }),
    })
    expect(refused.status).toBe(503)
    expect(refused.headers.get('x-sz-planned-pause')).toBe('multiplayer-capacity')
    expect(refused.headers.get('retry-after')).toBe('60')
    expect(await refused.json()).toEqual({ error: { code: 'CAPACITY_REACHED' } })
    // A sala que já jogava segue recebendo estado, sem fechamento.
    const before = first.host.snapshots.length
    await until(() => first.host.snapshots.length > before, 'a partida segue')
    expect(first.host.closedWith).toBeNull()
    const metrics = await fetch(`${harness.endpoint}/internal/v1/metrics`, {
      headers: { 'x-internal-token': INTERNAL_TOKEN },
    })
    const text = await metrics.text()
    expect(text).toContain('mp_refusals_total{cause="node-rooms",code="CAPACITY_REACHED"} 1')
    expect(text).toMatch(/mp_tick_step_ms_count \d+/)
  },
  60_000,
)
