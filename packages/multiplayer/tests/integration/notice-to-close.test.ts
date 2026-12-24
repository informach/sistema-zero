import { afterEach, expect } from 'bun:test'
import { PROFILE_REVOCATION_TOKEN_HEADER } from '@sistemazero/core/multiplayer/profile-revocation'
import { PUBLICATION_WITHDRAWAL_PATH } from '@sistemazero/core/multiplayer/publication-withdrawal'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import type { HostingDecision, HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import { ROOM_CLOSE_CODES } from '../../src/infrastructure/colyseus/authoritative-room'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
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
} from '../helpers/rooms-app'

// MP-25: do aviso ao socket fechado. O aviso imediato (revogação do Members/Auth ou publicação
// retirada do Hub) chega ao serviço de verdade, a sala reconfere pela regra de sempre e fecha os
// sockets em menos de 15 s; a medida `mp_notice_close_ms` registra o tempo. Sem aviso, a
// reconferência periódica fecha a sala da publicação retirada; sem resposta da fonte, nada fecha
// até ela responder.

const NOTICE_SLA_MS = 15_000
const harnesses: RoomsHarness[] = []
afterEach(async () => {
  for (const harness of harnesses.splice(0)) await harness.dispose()
})

/** A regra da equipe com direito vigente e reconferência marcada, que o teste pode revogar. */
function revocablePolicy(recheckInMs: number) {
  const team = new ConstructionTeamPolicy()
  const state = { revoked: false }
  const withRights = async (decision: Promise<HostingDecision>): Promise<HostingDecision> => {
    const d = await decision
    if (!d.allowed) return d
    const now = Date.now()
    return {
      ...d,
      policyVersion: 2,
      accessEnd: new Date(now + 60 * 60_000),
      recheckAt: new Date(now + recheckInMs),
    }
  }
  const policy: HostingPolicy = {
    authorizeRoom: (input) => withRights(team.authorizeRoom(input)),
    authorizeContinuation: async () =>
      state.revoked
        ? { allowed: false, reason: 'HOSTING_UNAVAILABLE' }
        : withRights(team.authorizeContinuation()),
    authorizeSeat: (input) => team.authorizeSeat(input),
    authorizeParticipation: (input) => team.authorizeParticipation(input),
    authorizeParticipationContinuation: () => team.authorizeParticipationContinuation(),
  }
  return { policy, state }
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
  await until(() => players.every((p) => p.info?.ready.length === 2), 'prontos')
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => players.every((p) => p.snapshots.length > 0), 'partida')
  return { roomId, players, binding, host }
}

async function notify(harness: RoomsHarness, path: string, body: unknown) {
  const response = await fetch(`${harness.endpoint}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      [PROFILE_REVOCATION_TOKEN_HEADER]: REVOCATION_TOKEN,
    },
    body: JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as unknown }
}

async function metricsText(harness: RoomsHarness) {
  const response = await fetch(`${harness.endpoint}/internal/v1/metrics`, {
    headers: { 'x-internal-token': INTERNAL_TOKEN },
  })
  expect(response.status).toBe(200)
  return response.text()
}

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
  'aviso de revogação de ponta a ponta: do aviso ao socket fechado em menos de 15 s, com a medida',
  async () => {
    const { policy, state } = revocablePolicy(30 * 60_000)
    const harness = await startRooms({ policy })
    harnesses.push(harness)
    const { roomId, players, binding } = await openAndPlay(harness)
    // O direito do autor acabou (o Members já sabe) e o aviso chega pela rota de verdade.
    state.revoked = true
    const sentAt = performance.now()
    const answer = await notify(harness, '/internal/v1/revocations', {
      accountId: null,
      profileIds: [binding.profileId],
      reason: 'access_ended',
    })
    expect(answer).toEqual({ status: 200, body: { rooms: 1 } })
    await until(
      () => players.every((p) => p.closedWith !== null),
      'sockets fechados pelo aviso',
      NOTICE_SLA_MS,
    )
    expect(performance.now() - sentAt).toBeLessThan(NOTICE_SLA_MS)
    expect(players.map((p) => p.closedWith)).toEqual([
      ROOM_CLOSE_CODES.ended,
      ROOM_CLOSE_CODES.ended,
    ])
    expect(players[0]!.refused.map((r) => r.code)).toContain('HOSTING_UNAVAILABLE')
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
    const metrics = await metricsText(harness)
    expect(metrics).toContain('mp_notice_close_ms_count 1')
    expect(metrics).toContain('mp_notice_close_ms_bucket{le="15000"} 1')
  },
  60_000,
)

dbTest(
  'publicação retirada: o aviso do Hub fecha as salas dela em menos de 15 s, e ela não abre sala nova',
  async () => {
    const harness = await startRooms()
    harnesses.push(harness)
    const { roomId, players, binding, host } = await openAndPlay(harness)
    harness.publications.withdraw(binding.publicationId)
    const sentAt = performance.now()
    const answer = await notify(harness, PUBLICATION_WITHDRAWAL_PATH, {
      publicationId: binding.publicationId,
      reason: 'moderated',
    })
    expect(answer).toEqual({ status: 200, body: { rooms: 1 } })
    await until(
      () => players.every((p) => p.closedWith !== null),
      'sockets fechados pela retirada',
      NOTICE_SLA_MS,
    )
    expect(performance.now() - sentAt).toBeLessThan(NOTICE_SLA_MS)
    expect(players.map((p) => p.closedWith)).toEqual([
      ROOM_CLOSE_CODES.ended,
      ROOM_CLOSE_CODES.ended,
    ])
    expect(players[1]!.refused.map((r) => r.code)).toContain('PUBLICATION_HIDDEN')
    await untilAsync(
      async () => (await closedRoom(harness, roomId))?.leases === 0,
      'vaga devolvida',
    )
    expect(await closedRoom(harness, roomId)).toEqual({
      status: 'closed',
      close_reason: 'publication-withdrawn',
      slots: 0,
      leases: 0,
    })
    expect(await metricsText(harness)).toContain('mp_notice_close_ms_count 1')
    // A publicação fora do ar não abre sala nova.
    const again = await post(
      harness,
      '/v1/rooms',
      host.actor,
      { origin: publicationRequest(binding) },
      { 'idempotency-key': key() },
    )
    expect(again.body.error?.code).toBe('PUBLICATION_HIDDEN')
  },
  60_000,
)

dbTest(
  'publicação retirada sem aviso: a reconferência periódica fecha a sala pelo mesmo motivo',
  async () => {
    const { policy } = revocablePolicy(4_000)
    const harness = await startRooms({ policy })
    harnesses.push(harness)
    const { roomId, players, binding } = await openAndPlay(harness)
    harness.publications.withdraw(binding.publicationId)
    await until(
      () => players.every((p) => p.closedWith !== null),
      'sala fechada na reconferência',
      15_000,
    )
    expect(await closedRoom(harness, roomId)).toMatchObject({
      status: 'closed',
      close_reason: 'publication-withdrawn',
    })
    // Sem aviso, nada entra na medida do aviso.
    expect(await metricsText(harness)).not.toContain('mp_notice_close_ms_count')
  },
  60_000,
)

dbTest(
  'publicação retirada com a fonte fora do ar: a sala não fecha sem resposta e fecha quando a fonte responde',
  async () => {
    const harness = await startRooms()
    harnesses.push(harness)
    const { roomId, players, binding } = await openAndPlay(harness)
    harness.publications.withdraw(binding.publicationId)
    harness.publications.unavailable = true
    const answer = await notify(harness, PUBLICATION_WITHDRAWAL_PATH, {
      publicationId: binding.publicationId,
      reason: 'author_withdrew',
    })
    expect(answer.status).toBe(200)
    // Sem resposta não é "retirada": a sala segue e pergunta de novo.
    await untilAsync(
      async () => harness.publications.visibilityChecks >= 2,
      'a sala perguntou de novo',
    )
    expect(players.map((p) => p.closedWith)).toEqual([null, null])
    expect((await closedRoom(harness, roomId))?.status).toBe('running')
    harness.publications.unavailable = false
    await until(
      () => players.every((p) => p.closedWith !== null),
      'fechada quando a fonte respondeu',
      10_000,
    )
    expect((await closedRoom(harness, roomId))?.close_reason).toBe('publication-withdrawn')
  },
  60_000,
)
