import { afterEach, expect } from 'bun:test'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import type { HostingDecision, HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import { ROOM_CLOSE_CODES } from '../../src/infrastructure/colyseus/authoritative-room'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { dbTest } from '../helpers/db-test'
import { key, publicationRequest } from '../helpers/room-service'
import {
  manifestFor,
  Player,
  post,
  type RoomsHarness,
  startRooms,
  until,
  untilAsync,
  uuidN,
} from '../helpers/rooms-app'

// MP-25: o fim do direito de hospedar (T) vale no instante, com a sala aberta e jogando. Nenhuma
// ação é confirmada depois de T, os sockets fecham com o código de fim e o slot do autor e a vaga
// de quem hospeda voltam; a publicação não é tocada.

const harnesses: RoomsHarness[] = []
afterEach(async () => {
  for (const harness of harnesses.splice(0)) await harness.dispose()
})

/** A regra da equipe com o fim do direito que o Members daria (renovar devolve o mesmo fim). */
function policyEndingAt(end: () => Date): HostingPolicy {
  const team = new ConstructionTeamPolicy()
  const withEnd = async (decision: Promise<HostingDecision>) => {
    const d = await decision
    return d.allowed
      ? { ...d, policyVersion: 2, accessEnd: end(), recheckAt: new Date(end().getTime() - 60_000) }
      : d
  }
  return {
    authorizeRoom: (input) => withEnd(team.authorizeRoom(input)),
    authorizeContinuation: () => withEnd(team.authorizeContinuation()),
    authorizeSeat: (input) => team.authorizeSeat(input),
    authorizeParticipation: (input) => team.authorizeParticipation(input),
    authorizeParticipationContinuation: () => team.authorizeParticipationContinuation(),
  }
}

async function openAndPlay(harness: RoomsHarness) {
  const manifest = manifestFor(race2d, harness.kernelHash)
  harness.artifacts.register(manifest.rulesHash, race2d)
  const binding = harness.publications.register(manifest)
  const host = new Player(harness)
  const created = await post<{ room: { roomId: string; generation: number } }>(
    harness,
    '/v1/rooms',
    host.actor,
    { origin: publicationRequest(binding) },
    { 'idempotency-key': key() },
  )
  if (created.status !== 201) throw new Error(`sala recusada: ${created.body.error?.code}`)
  const { roomId, generation } = created.body.room
  const players = [host, new Player(harness)]
  for (const player of players) await player.join(roomId, generation)
  for (const player of players) player.send(ROOM_CLIENT_MESSAGES.ready)
  await until(() => players.every((p) => p.info?.ready.length === 2), 'todos prontos')
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => players.every((p) => p.snapshots.length > 0), 'primeiro estado')
  return { roomId, players }
}

const collect = (operationId: string) => ({
  operationId,
  expectedRevision: 0,
  action: 'collect',
  entityId: 10,
  values: [10, 0, 1, 0],
  viewTick: 0,
})

async function closedRoom(harness: RoomsHarness, roomId: string) {
  const [row] = await harness.rig.db.sql<
    { status: string; close_reason: string | null; slots: number; leases: number }[]
  >`select status, close_reason,
      (select count(*)::integer from multiplayer.author_room_slots where room_id=${roomId}) as slots,
      (select count(*)::integer from multiplayer.host_room_leases where room_id=${roomId}) as leases
    from multiplayer.rooms where id=${roomId}`
  return row
}

dbTest(
  'comando exatamente em T: nada é confirmado, a sala acaba e devolve slot e vaga',
  async () => {
    let wall = Date.now()
    const end = wall + 10 * 60_000
    const harness = await startRooms({
      policy: policyEndingAt(() => new Date(end)),
      wallClock: () => wall,
    })
    harnesses.push(harness)
    const { roomId, players } = await openAndPlay(harness)
    // O relógio de parede chega a T; a ação sai no mesmo instante, antes da volta da limpeza.
    wall = end
    players[1]!.send(ROOM_CLIENT_MESSAGES.command, collect(uuidN(25)))
    await until(() => players.every((p) => p.closedWith !== null), 'sockets fechados em T')
    expect(players.map((p) => p.closedWith)).toEqual([
      ROOM_CLOSE_CODES.ended,
      ROOM_CLOSE_CODES.ended,
    ])
    const outcomes = players.flatMap((p) => p.snapshots.flatMap((s) => s.outcomes))
    expect(outcomes.some((o) => o.operationId === uuidN(25))).toBe(false)
    expect(players.some((p) => p.acks.includes(uuidN(25)))).toBe(false)
    await untilAsync(
      async () => (await closedRoom(harness, roomId))?.leases === 0,
      'vaga devolvida',
    )
    expect(await closedRoom(harness, roomId)).toEqual({
      status: 'closed',
      close_reason: 'access-ended',
      slots: 0,
      leases: 0,
    })
  },
  60_000,
)

dbTest(
  'caso real curto, sem relógio de mentira: a sala jogando acaba no fim do direito',
  async () => {
    // O fim é daqui a pouco no relógio do processo: o vigia de verdade (timers reais) decide.
    const end = Date.now() + 8_000
    const harness = await startRooms({ policy: policyEndingAt(() => new Date(end)) })
    harnesses.push(harness)
    const { roomId, players } = await openAndPlay(harness)
    expect(Date.now()).toBeLessThan(end)
    expect(players.some((p) => p.closedWith !== null)).toBe(false)
    await until(
      () => players.every((p) => p.closedWith !== null),
      'sockets fechados no fim',
      20_000,
    )
    const closedAt = Date.now()
    expect(closedAt).toBeGreaterThanOrEqual(end)
    expect(closedAt - end).toBeLessThan(2_000)
    await untilAsync(
      async () => (await closedRoom(harness, roomId))?.leases === 0,
      'vaga devolvida',
    )
    expect(await closedRoom(harness, roomId)).toEqual({
      status: 'closed',
      close_reason: 'access-ended',
      slots: 0,
      leases: 0,
    })
  },
  60_000,
)

dbTest(
  'MP-14 (Passo 2): o limite do dia tira da sala viva só aquela pessoa; quem hospeda e os colegas seguem jogando',
  async () => {
    // A criança que entrou pelo convite chega ao limite do dia no meio da partida (o Members nega a
    // reconferência do lugar dela, como a chave dos pais: `daily_limit` vira `ACCESS_ENDED`).
    const limited = new Set<string>()
    const team = new ConstructionTeamPolicy()
    // Quem entra pelo convite é uma pessoa comum (a equipe é dispensada da reconferência do lugar);
    // a regra dela é a do Members: participar permitido, reconferido de pouco em pouco.
    const participating = (): HostingDecision => ({
      allowed: true,
      policyVersion: 2,
      rightsEpoch: 0,
      accessEnd: null,
      recheckAt: new Date(Date.now() + 500),
    })
    const harness = await startRooms({
      policy: {
        authorizeRoom: (input) => team.authorizeRoom(input),
        authorizeContinuation: () => team.authorizeContinuation(),
        authorizeSeat: async (input) =>
          input.admitted ? participating() : team.authorizeSeat(input),
        authorizeParticipation: async () => participating(),
        authorizeParticipationContinuation: async (input) =>
          limited.has(input.participant.profileId)
            ? { allowed: false, reason: 'ACCESS_ENDED' }
            : participating(),
      },
    })
    harnesses.push(harness)
    const manifest = manifestFor(race2d, harness.kernelHash)
    harness.artifacts.register(manifest.rulesHash, race2d)
    const invitedId = crypto.randomUUID()
    const invited = new Player(harness, {
      subjectId: invitedId,
      accountId: invitedId,
      role: 'customer',
      delegatedSession: false,
    })
    // A sala é da família de quem é convidado (o pedido não espera outro responsável).
    const binding = harness.publications.register(manifest, { accountId: invited.actor.subjectId })
    const host = new Player(harness)
    const created = await post<{ room: { roomId: string; generation: number } }>(
      harness,
      '/v1/rooms',
      host.actor,
      { origin: publicationRequest(binding) },
      { 'idempotency-key': key() },
    )
    if (created.status !== 201) throw new Error(`sala recusada: ${created.body.error?.code}`)
    const { roomId, generation } = created.body.room
    await host.join(roomId, generation)
    const colleague = await new Player(harness).join(roomId, generation)
    const issued = await post<{ invitation: { code: string } }>(
      harness,
      `/v1/rooms/${roomId}/invitations`,
      host.actor,
      {},
    )
    const asked = await post<{ request: { id: string } }>(
      harness,
      '/v1/invitations/request',
      invited.actor,
      { code: issued.body.invitation.code },
    )
    const approved = await post(
      harness,
      `/v1/rooms/${roomId}/admissions/${asked.body.request.id}/approve`,
      host.actor,
      {},
    )
    expect(approved.status).toBe(200)
    await invited.join(roomId, generation)
    const players = [host, colleague, invited]
    for (const player of players) player.send(ROOM_CLIENT_MESSAGES.ready)
    await until(() => players.every((p) => p.info?.ready.length === 3), 'todos prontos')
    host.send(ROOM_CLIENT_MESSAGES.start)
    await until(() => players.every((p) => p.snapshots.length > 0), 'primeiro estado')
    // O dia acabou só para quem foi convidado.
    limited.add(invited.actor.subjectId)
    await until(() => invited.closedWith !== null, 'só quem chegou ao limite sai', 15_000)
    expect(invited.closedWith).toBe(ROOM_CLOSE_CODES.ended)
    expect(invited.refused.map((refusal) => refusal.code)).toContain('ACCESS_ENDED')
    // A sala segue: quem hospeda e o colega continuam conectados e o jogo continua confirmando.
    const before = host.snapshots.length
    colleague.send(ROOM_CLIENT_MESSAGES.command, collect(uuidN(31)))
    await until(() => host.snapshots.length > before + 2, 'o jogo continua')
    expect([host.closedWith, colleague.closedWith]).toEqual([null, null])
    const [room] = await harness.rig.db.sql<{ status: string }[]>`
      select status from multiplayer.rooms where id=${roomId}`
    expect(room?.status).not.toBe('closed')
  },
  60_000,
)
