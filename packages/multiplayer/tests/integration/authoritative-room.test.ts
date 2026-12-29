import { afterEach, expect } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import race3d from '../../../multiplayer-sim/tests/fixtures/3d-race.json'
import cards from '../../../multiplayer-sim/tests/fixtures/rules/cards.json'
import { ROOM_CLOSE_CODES } from '../../src/infrastructure/colyseus/authoritative-room'
import { dbTest } from '../helpers/db-test'
import { key, publicationRequest, teamActor } from '../helpers/room-service'
import {
  INTERNAL_TOKEN,
  manifestFor,
  Player,
  post,
  type RoomsHarness,
  rulesHashOf,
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

async function openRoom(
  harness: RoomsHarness,
  rules: unknown,
  host = new Player(harness),
  /** A conta da sala (a família): por padrão, uma conta qualquer. */
  account?: string,
) {
  const manifest = manifestFor(rules, harness.kernelHash)
  harness.artifacts.register(manifest.rulesHash, rules)
  const binding = harness.publications.register(manifest, account ? { accountId: account } : {})
  const created = await post<{ room: { roomId: string; generation: number } }>(
    harness,
    '/v1/rooms',
    host.actor,
    { origin: publicationRequest(binding) },
    { 'idempotency-key': key() },
  )
  if (created.status !== 201) throw new Error(`sala recusada: ${created.body.error?.code}`)
  return { host, roomId: created.body.room.roomId, generation: created.body.room.generation }
}

async function startMatch(host: Player, players: Player[]) {
  for (const player of players) player.send(ROOM_CLIENT_MESSAGES.ready)
  await until(
    () => players.every((player) => player.info?.ready.length === players.length),
    'todos prontos',
  )
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => players.every((player) => player.snapshots.length > 0), 'primeiro estado')
}

const collect = (operationId: string) => ({
  operationId,
  expectedRevision: 0,
  action: 'collect',
  entityId: 10,
  values: [10, 0, 1, 0],
  viewTick: 0,
})

async function roomRow(harness: RoomsHarness, roomId: string) {
  const [row] = await harness.rig.db.sql<
    { status: string; close_reason: string | null }[]
  >`select status, close_reason from multiplayer.rooms where id=${roomId}`
  return row
}

dbTest(
  'quatro jogadores, quinto recusado; o servidor decide a coleta e recusa o que o cliente inventa',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const players = [host, new Player(harness), new Player(harness), new Player(harness)]
    for (const player of players) await player.join(roomId, generation)
    expect(players.map((player) => player.slot).sort()).toEqual([1, 2, 3, 4])
    const fifth = new Player(harness)
    expect((await fifth.reserve(roomId, generation)).body.error?.code).toBe('PLAYER_LIMIT')
    await startMatch(host, players)
    // Ninguém escolhe placar, vaga ou regra: as duas coletas da mesma moeda contam uma vez.
    players[0]!.send(ROOM_CLIENT_MESSAGES.command, collect(uuidN(1)))
    players[1]!.send(ROOM_CLIENT_MESSAGES.command, collect(uuidN(2)))
    await until(
      () =>
        players[0]!.snapshots.some((s) => s.outcomes.some((o) => o.operationId === uuidN(1))) &&
        players[1]!.snapshots.some((s) => s.outcomes.some((o) => o.operationId === uuidN(2))),
      'resultado das duas coletas',
    )
    const accepted = players
      .flatMap((player) => player.snapshots.flatMap((s) => s.outcomes))
      .filter((o) => o.accepted && (o.operationId === uuidN(1) || o.operationId === uuidN(2)))
    expect(accepted).toHaveLength(1)
    await until(
      () =>
        players[2]!.latest?.publicState.objectives.find((o) => o.objectiveId === 'coins')
          ?.progress === 1,
      'placar confirmado igual para quem não coletou',
    )
    // Ação que não existe nas regras, vaga escolhida pelo cliente e mensagem fora do protocolo.
    players[2]!.send(ROOM_CLIENT_MESSAGES.command, { ...collect(uuidN(3)), action: 'set-score' })
    players[2]!.send(ROOM_CLIENT_MESSAGES.input, {
      seq: 1,
      tick: 1,
      action: 'move',
      values: [0, 0],
      playerSlot: 1,
    })
    players[2]!.send('mp.debug-score', { value: 999 })
    await until(() => players[2]!.refused.length >= 3, 'três recusas')
    expect(players[2]!.refused.map((r) => r.code).sort()).toEqual([
      'PROTOCOL_MISMATCH',
      'PROTOCOL_MISMATCH',
      'RULES_INVALID',
    ])
    expect(players[2]!.closedWith).toBeNull()
    // Comando só do anfitrião, pedido por outra vaga.
    players[3]!.send(ROOM_CLIENT_MESSAGES.pause)
    await until(
      () => players[3]!.refused.some((r) => r.code === 'SPACE_FORBIDDEN'),
      'pausa recusada',
    )
    // O matchmaking público do Colyseus não abre salas por fora da reserva.
    const bypass = await fetch(`${harness.endpoint}/matchmake/joinOrCreate/mp-authoritative`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })
    expect(bypass.status).not.toBe(200)
    expect(bypass.headers.get('access-control-allow-origin')).toBeNull()
  },
  60_000,
)

/** GET na API das salas com a identidade da borda (a conta pode ser outra que o perfil). */
async function getAs(
  harness: RoomsHarness,
  path: string,
  actor: { subjectId: string; role: string },
  extra: Record<string, string> = {},
) {
  const response = await fetch(`${harness.endpoint}${path}`, {
    headers: {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': actor.subjectId,
      'x-auth-user-role': actor.role,
      'x-auth-user-status': 'active',
      ...extra,
    },
  })
  return { status: response.status, body: (await response.json()) as Record<string, unknown> }
}

dbTest(
  'MP-45 de ponta a ponta: convite, pedido cancelado e refeito, aprovação, lugar, partida e reação',
  async () => {
    const harness = await rooms()
    // Quem é chamado é da família da sala (a conta da sala é a dele); quem abre é outra pessoa.
    const guest = new Player(harness)
    const { host, roomId, generation } = await openRoom(
      harness,
      race2d,
      new Player(harness),
      guest.actor.subjectId,
    )
    await host.join(roomId, generation)
    const issued = await post<{ invitation: { code: string } }>(
      harness,
      `/v1/rooms/${roomId}/invitations`,
      host.actor,
      {},
    )
    expect(issued.status).toBe(201)
    const code = issued.body.invitation.code
    const ask = () =>
      post<{ request: { id: string; status: string } }>(
        harness,
        '/v1/invitations/request',
        guest.actor,
        { code },
      )
    // Pede e desiste: o pedido cancelado some da lista de quem abriu.
    const first = await ask()
    expect(first.body.request.status).toBe('pending')
    const cancelled = await post<{ request: { status: string } }>(
      harness,
      `/v1/admissions/${first.body.request.id}/cancel`,
      guest.actor,
      {},
    )
    expect(cancelled.body.request.status).toBe('cancelled')
    expect((await getAs(harness, `/v1/rooms/${roomId}/admissions`, host.actor)).body).toEqual({
      requests: [],
    })
    // Pede de novo (um pedido novo) e quem abriu aprova.
    const asked = await ask()
    expect(asked.body.request.id).not.toBe(first.body.request.id)
    const decided = await post(
      harness,
      `/v1/rooms/${roomId}/admissions/${asked.body.request.id}/approve`,
      host.actor,
      {},
    )
    expect(decided.status).toBe(200)
    const status = await getAs(harness, `/v1/admissions/${asked.body.request.id}`, guest.actor)
    expect(status.body).toMatchObject({
      request: { status: 'approved', room: { roomId, generation } },
    })
    await guest.join(roomId, generation)
    // Os lugares para quem tem lugar: quem abriu e você; sem lugar, nada.
    const roster = await getAs(harness, `/v1/rooms/${roomId}/roster`, guest.actor)
    expect(roster.status).toBe(200)
    expect(
      (roster.body.players as { host: boolean; you: boolean }[]).map((p) => [p.host, p.you]),
    ).toEqual([
      [true, false],
      [false, true],
    ])
    const outsider = new Player(harness)
    expect((await getAs(harness, `/v1/rooms/${roomId}/roster`, outsider.actor)).status).toBe(404)
    // A partida e a reação de quem entrou chegam a quem abriu.
    await startMatch(host, [host, guest])
    guest.send(ROOM_CLIENT_MESSAGES.react, { reaction: 'valeu' })
    await until(() => host.reactions.length === 1, 'a reação de quem entrou')
    expect(host.reactions[0]).toEqual({ slot: guest.slot, reaction: 'valeu' })
  },
  60_000,
)

dbTest(
  'MP-45: reação pronta vai a todos com o número do lugar, uma a cada 2 s por pessoa, sem texto livre',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const players = [host, new Player(harness), new Player(harness)]
    for (const player of players) await player.join(roomId, generation)
    const second = players[1]!
    second.send(ROOM_CLIENT_MESSAGES.react, { reaction: 'boa' })
    await until(
      () => players.every((player) => player.reactions.length === 1),
      'a reação chegou a todos',
    )
    for (const player of players)
      expect(player.reactions).toEqual([{ slot: second.slot, reaction: 'boa' }])
    // Logo em seguida: recusada pelo limite, e ninguém recebe.
    second.send(ROOM_CLIENT_MESSAGES.react, { reaction: 'haha' })
    await until(() => second.refused.some((r) => r.code === 'RATE_LIMITED'), 'limite de 2 s')
    // Texto livre, reação fora da lista ou campo a mais: fora do protocolo.
    host.send(ROOM_CLIENT_MESSAGES.react, { reaction: 'oi, me chama' })
    host.send(ROOM_CLIENT_MESSAGES.react, { reaction: 'boa', text: 'oi' })
    await until(
      () => host.refused.filter((r) => r.code === 'PROTOCOL_MISMATCH').length >= 2,
      'recusas de formato',
    )
    // Outra pessoa reage na hora: o limite é por pessoa.
    players[2]!.send(ROOM_CLIENT_MESSAGES.react, { reaction: 'uau' })
    await until(() => host.reactions.length === 2, 'a reação de outra pessoa')
    expect(host.reactions[1]).toEqual({ slot: players[2]!.slot, reaction: 'uau' })
    // Passados os 2 s, a mesma pessoa reage de novo.
    await new Promise((resolve) => setTimeout(resolve, limits.reactionIntervalMs + 50))
    second.send(ROOM_CLIENT_MESSAGES.react, { reaction: 'valeu' })
    await until(() => host.reactions.length === 3, 'a segunda reação depois do intervalo')
    expect(players.every((player) => player.closedWith === null)).toBe(true)
  },
  60_000,
)

dbTest(
  'reconexão dentro do prazo conserva lugar e época; quem não volta sai da partida',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const two = new Player(harness)
    const three = new Player(harness)
    const players = [host, two, three]
    for (const player of players) await player.join(roomId, generation)
    await startMatch(host, players)
    const before = two.info!.you
    // Queda sem consentimento.
    await two.room!.leave(false)
    await until(() => two.closedWith !== null, 'queda')
    await Bun.sleep(300)
    await two.join(roomId, generation)
    await until(() => two.info !== null && two.snapshots.length > 1, 'estado depois da volta')
    expect(two.info!.you).toEqual(before)
    expect(two.slot).toBe(before.slot)
    // A terceira cai e o prazo de reconexão vence: a sala tira a vaga do kernel.
    await three.room!.leave(false)
    await until(() => three.closedWith !== null, 'queda da terceira')
    await Bun.sleep(300)
    harness.rig.clock.set(new Date(Date.now() + limits.reconnectMs + 5_000).toISOString())
    await until(() => (host.info?.players ?? []).length === 2, 'saída de quem não voltou', 15_000)
    expect(host.info!.players).not.toContain(three.slot)
  },
  60_000,
)

dbTest(
  'a queda de quem segurava a seta solta o movimento: o personagem não corre sozinho na queda',
  async () => {
    // MP-39 a 43: a soltura da seta foi com o socket que caiu. A sala solta por quem caiu; sem
    // isso, o controle guardado na velocidade levava o personagem para fora da tela.
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const two = new Player(harness)
    for (const player of [host, two]) await player.join(roomId, generation)
    await startMatch(host, [host, two])
    const heroX = () =>
      host.latest!.publicState.entities.find(
        (entity) => entity.definitionId === 'hero' && entity.ownerSlot === two.slot,
      )!.position[0]!
    const start = heroX()
    two.send(ROOM_CLIENT_MESSAGES.input, {
      seq: 1,
      tick: two.latest!.publicState.tick,
      action: 'move',
      values: [1, 0],
    })
    await until(() => heroX() > start + 0.5, 'andando com a seta segurada')
    // Queda sem consentimento, com a seta ainda segurada (a soltura nunca saiu).
    await two.room!.leave(false)
    await until(() => two.closedWith !== null, 'queda')
    // O personagem para: duas leituras em ticks diferentes no mesmo lugar...
    let seen = { tick: -1, y: Number.NaN }
    await until(() => {
      const tick = host.latest!.publicState.tick
      if (tick === seen.tick) return false
      const still = heroX() === seen.y
      seen = { tick, y: heroX() }
      return still
    }, 'o personagem de quem caiu parado')
    // ...e segue parado 30 ticks depois, ainda sem a pessoa voltar.
    const stoppedAt = seen
    await until(() => host.latest!.publicState.tick >= stoppedAt.tick + 30, '30 ticks')
    expect(heroX()).toBe(stoppedAt.y)
  },
  60_000,
)

dbTest(
  'pausa e retomada pelo anfitrião: nada anda pausado e ninguém cai',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const two = new Player(harness)
    for (const player of [host, two]) await player.join(roomId, generation)
    await startMatch(host, [host, two])
    host.send(ROOM_CLIENT_MESSAGES.pause)
    await until(() => host.info?.status === 'paused', 'pausada')
    const tick = host.latest!.publicState.tick
    two.send(ROOM_CLIENT_MESSAGES.input, {
      seq: tick + 1,
      tick: tick + 1,
      action: 'move',
      values: [1, 0],
    })
    two.send(ROOM_CLIENT_MESSAGES.command, {
      ...collect(uuidN(40)),
      action: 'fire',
      entityId: null,
      values: [],
    })
    await Bun.sleep(500)
    expect(host.latest!.publicState.tick).toBe(tick)
    expect(two.closedWith).toBeNull()
    host.send(ROOM_CLIENT_MESSAGES.resume)
    await until(
      () => two.snapshots.some((s) => s.outcomes.some((o) => o.operationId === uuidN(40))),
      'a ação pausada vale no próximo tick',
    )
  },
  60_000,
)

dbTest(
  'recomeço pelo anfitrião com a partida rodando: volta ao lobby, ninguém cai, a rodada 2 abre',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const two = new Player(harness)
    for (const player of [host, two]) await player.join(roomId, generation)
    await startMatch(host, [host, two])
    await Bun.sleep(200)
    host.send(ROOM_CLIENT_MESSAGES.restart)
    await until(() => host.info?.status === 'lobby' && two.info?.status === 'lobby', 'lobby')
    expect(host.info!.round).toBe(1)
    host.snapshots = []
    two.snapshots = []
    await startMatch(host, [host, two])
    await until(() => host.info?.round === 2, 'rodada 2')
    await Bun.sleep(300)
    expect(host.closedWith).toBeNull()
    expect(two.closedWith).toBeNull()
    expect(host.latest!.publicState.tick).toBeGreaterThan(1)
  },
  60_000,
)

dbTest(
  'posse tomada por outra geração: a sala para de confirmar e tira todos',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const two = new Player(harness)
    for (const player of [host, two]) await player.join(roomId, generation)
    await startMatch(host, [host, two])
    // Outro processo recupera a sala (geração nova, dono novo), como faria a recuperação (6.5).
    await harness.rig.db.sql`update multiplayer.rooms
      set status='recovering', generation=generation+1, process_id=${crypto.randomUUID()},
          lease_until=lease_until + interval '1 minute'
      where id=${roomId}`
    await until(
      () =>
        host.closedWith === ROOM_CLOSE_CODES.fenced && two.closedWith === ROOM_CLOSE_CODES.fenced,
      'sala cercada pela posse perdida',
      10_000,
    )
    const [row] = await harness.rig.db.sql<{ status: string; generation: number }[]>`
      select status, generation::integer as generation from multiplayer.rooms where id=${roomId}`
    // A sala não é mais deste processo: ele não a fecha nem a altera.
    expect(row).toEqual({ status: 'recovering', generation: generation + 1 })
    await until(() => harness.app.pool!.stats().rooms === 0, 'kernel liberado')
  },
  60_000,
)

dbTest(
  'reserva consumida vale uma vez, e só para quem a recebeu',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const seat = await host.reserve(roomId, generation)
    const stranger = teamActor()
    const stolen = await post(harness, `/v1/rooms/${roomId}/connect`, stranger, {
      generation,
      reservationId: seat.body.seat.reservationId,
    })
    expect(stolen.body.error?.code).toBe('TICKET_INVALID')
    await host.connect(roomId, generation, seat.body.seat.reservationId)
    await until(() => host.info !== null, 'entrada')
    const reused = await post(harness, `/v1/rooms/${roomId}/connect`, host.actor, {
      generation,
      reservationId: seat.body.seat.reservationId,
    })
    expect(reused.body.error?.code).toBe('TICKET_INVALID')
    const stale = await post(harness, `/v1/rooms/${roomId}/connect`, host.actor, {
      generation: generation + 1,
      reservationId: seat.body.seat.reservationId,
    })
    expect(stale.body.error?.code).toBe('TICKET_INVALID')
  },
  60_000,
)

dbTest(
  'kernel diferente do qualificado e regras que não batem com o hash não abrem a sala',
  async () => {
    const harness = await rooms()
    const host = new Player(harness)
    const wrongKernel = manifestFor(race2d, 'b'.repeat(64))
    harness.artifacts.register(wrongKernel.rulesHash, race2d)
    const binding = harness.publications.register(wrongKernel)
    const created = await post<{ room: { roomId: string; generation: number } }>(
      harness,
      '/v1/rooms',
      host.actor,
      { origin: publicationRequest(binding) },
      { 'idempotency-key': key() },
    )
    const seat = await host.reserve(created.body.room.roomId, created.body.room.generation)
    const refused = await post(
      harness,
      `/v1/rooms/${created.body.room.roomId}/connect`,
      host.actor,
      {
        generation: created.body.room.generation,
        reservationId: seat.body.seat.reservationId,
      },
    )
    expect(refused.body.error?.code).toBe('PROTOCOL_MISMATCH')
    expect(await roomRow(harness, created.body.room.roomId)).toEqual({
      status: 'closed',
      close_reason: 'kernel-mismatch',
    })
    // Regras com hash diferente do gravado na reserva.
    const other = new Player(harness)
    const manifest = manifestFor(race2d, harness.kernelHash)
    harness.artifacts.register(manifest.rulesHash, cards)
    const second = harness.publications.register(manifest)
    const room = await post<{ room: { roomId: string; generation: number } }>(
      harness,
      '/v1/rooms',
      other.actor,
      { origin: publicationRequest(second) },
      { 'idempotency-key': key() },
    )
    const otherSeat = await other.reserve(room.body.room.roomId, room.body.room.generation)
    const mismatch = await post(
      harness,
      `/v1/rooms/${room.body.room.roomId}/connect`,
      other.actor,
      {
        generation: room.body.room.generation,
        reservationId: otherSeat.body.seat.reservationId,
      },
    )
    expect(mismatch.body.error?.code).toBe('RULES_INVALID')
    expect((await roomRow(harness, room.body.room.roomId))?.close_reason).toBe('rules-mismatch')
    expect(rulesHashOf(cards)).not.toBe(manifest.rulesHash)
  },
  60_000,
)

dbTest(
  'sem a publicação resolvida (produção até a 6.4), nenhuma sala abre',
  async () => {
    const harness = await rooms({ artifacts: null })
    const host = new Player(harness)
    const manifest = manifestFor(race2d, harness.kernelHash)
    const binding = harness.publications.register(manifest)
    const created = await post<{ room: { roomId: string; generation: number } }>(
      harness,
      '/v1/rooms',
      host.actor,
      { origin: publicationRequest(binding) },
      { 'idempotency-key': key() },
    )
    const seat = await host.reserve(created.body.room.roomId, created.body.room.generation)
    const refused = await post(
      harness,
      `/v1/rooms/${created.body.room.roomId}/connect`,
      host.actor,
      {
        generation: created.body.room.generation,
        reservationId: seat.body.seat.reservationId,
      },
    )
    expect(refused.body.error?.code).toBe('OWNERSHIP_UNRESOLVED')
  },
  60_000,
)

dbTest(
  'três salas ao mesmo tempo, cooperação, turnos com cartas ocultas e ação 3D: o privado nunca vai a outro',
  async () => {
    const harness = await rooms()
    const coop = await openRoom(harness, race2d)
    const turns = await openRoom(harness, cards)
    const action = await openRoom(harness, race3d)
    const groups = [
      { room: coop, players: [coop.host, new Player(harness)] },
      { room: turns, players: [turns.host, new Player(harness), new Player(harness)] },
      { room: action, players: [action.host, new Player(harness)] },
    ]
    for (const group of groups)
      for (const player of group.players)
        await player.join(group.room.roomId, group.room.generation)
    await Promise.all(groups.map((group) => startMatch(group.room.host, group.players)))
    // Na ação competitiva, controles e um tiro de verdade passam pelo socket.
    const shooter = groups[2]!.players[0]!
    for (let n = 1; n <= 10; n++)
      shooter.send(ROOM_CLIENT_MESSAGES.input, {
        seq: (shooter.latest?.publicState.tick ?? 0) + n,
        tick: shooter.latest?.publicState.tick ?? 0,
        action: 'move',
        values: [0.5, 0.5, 0],
      })
    shooter.send(ROOM_CLIENT_MESSAGES.command, {
      ...collect(uuidN(60)),
      action: 'fire',
      entityId: null,
      values: [],
      viewTick: shooter.latest?.publicState.tick ?? 0,
    })
    await until(
      () => shooter.snapshots.some((s) => s.outcomes.some((o) => o.operationId === uuidN(60))),
      'o tiro confirmado na ação 3D',
    )
    await Bun.sleep(300)
    for (const group of groups) {
      for (const player of group.players) {
        expect(player.snapshots.length).toBeGreaterThan(0)
        for (const snapshot of player.snapshots) {
          expect(snapshot.simulationId).toBe(group.room.roomId)
          expect(snapshot.privateState.playerSlot).toBe(player.slot as 1 | 2 | 3 | 4)
          for (const entity of snapshot.privateState.entities)
            expect(entity.ownerSlot).toBe(player.slot as 1 | 2 | 3 | 4)
        }
      }
    }
    expect(groups[2]!.players[0]!.latest!.publicState.mode).toBe('competitive-action')
    for (const snapshot of groups[1]!.players.flatMap((p) => p.snapshots))
      for (const entity of snapshot.publicState.entities)
        if (entity.definitionId === 'hand') expect(entity.fields).toEqual([])
  },
  60_000,
)

dbTest(
  'mensagem acima do teto derruba só aquela conexão; a sala segue',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const two = new Player(harness)
    for (const player of [host, two]) await player.join(roomId, generation)
    await startMatch(host, [host, two])
    two.send(ROOM_CLIENT_MESSAGES.command, {
      ...collect(uuidN(50)),
      values: Array.from({ length: 4000 }, () => 0),
    })
    await until(() => two.closedWith !== null, 'conexão derrubada')
    const seen = host.snapshots.length
    await until(() => host.snapshots.length > seen + 3, 'a sala continua')
    expect(host.closedWith).toBeNull()
  },
  60_000,
)

dbTest(
  'cem ciclos de abrir, jogar e fechar sem sobrar sala, processo, lugar ou slot',
  async () => {
    // Cem salas da mesma conta em segundos passam do orçamento por conta (MP-55), que tem prova
    // própria (`privacy-http.test.ts`): aqui a prova é de vazamento, não de abuso.
    const harness = await rooms({ budgets: null })
    const host = new Player(harness)
    const guest = new Player(harness)
    for (let cycle = 0; cycle < 100; cycle++) {
      const { roomId, generation } = await openRoom(harness, race2d, host)
      host.info = null
      host.snapshots = []
      guest.info = null
      guest.snapshots = []
      await host.join(roomId, generation)
      await guest.join(roomId, generation)
      await startMatch(host, [host, guest])
      const closed = await post(harness, `/v1/rooms/${roomId}/close`, host.actor, { generation })
      expect(closed.status).toBe(200)
      await until(
        () =>
          host.closedWith === ROOM_CLOSE_CODES.ended && guest.closedWith === ROOM_CLOSE_CODES.ended,
        `fim da sala no ciclo ${cycle}`,
      )
      expect((await roomRow(harness, roomId))?.status).toBe('closed')
    }
    await until(() => harness.app.pool!.stats().rooms === 0, 'kernel liberado')
    // MP-18: o Colyseus deste processo também não guarda sala nem conexão dos cem ciclos.
    await untilAsync(
      async () => (await harness.app.gateway!.localLoad()).rooms === 0,
      'Colyseus vazio',
    )
    expect(await harness.app.gateway!.localLoad()).toEqual({ rooms: 0, clients: 0 })
    expect(await harness.app.gateway!.localRooms()).toEqual([])
    const [open] = await harness.rig.db.sql<
      { rooms: number; seats: number; slots: number; leases: number }[]
    >`select
        (select count(*)::integer from multiplayer.rooms where status <> 'closed') as rooms,
        (select count(*)::integer from multiplayer.room_participants where status <> 'left') as seats,
        (select count(*)::integer from multiplayer.author_room_slots where room_id is not null) as slots,
        (select count(*)::integer from multiplayer.host_room_leases) as leases`
    expect(open).toEqual({ rooms: 0, seats: 0, slots: 0, leases: 0 })
    expect(harness.app.pool!.stats().processes).toBeLessThanOrEqual(1)
  },
  240_000,
)

dbTest(
  'MP-18: prontidão; o anfitrião não começa enquanto alguém na sala não disse que está pronto',
  async () => {
    const harness = await rooms()
    const { host, roomId, generation } = await openRoom(harness, race2d)
    const guest = new Player(harness)
    for (const player of [host, guest]) await player.join(roomId, generation)
    host.send(ROOM_CLIENT_MESSAGES.ready)
    await until(() => guest.info?.ready.length === 1, 'só o anfitrião pronto')
    host.send(ROOM_CLIENT_MESSAGES.start)
    await until(
      () => host.refused.some((r) => r.code === 'ADMISSION_PENDING'),
      'começo recusado por prontidão',
    )
    await Bun.sleep(300)
    expect(host.snapshots.length + guest.snapshots.length).toBe(0)
    guest.send(ROOM_CLIENT_MESSAGES.ready)
    await until(() => host.info?.ready.length === 2, 'os dois prontos')
    host.send(ROOM_CLIENT_MESSAGES.start)
    await until(() => [host, guest].every((p) => p.snapshots.length > 0), 'a partida começa')
  },
  60_000,
)
