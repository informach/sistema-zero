import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { parseKeyRing } from '@sistemazero/core/multiplayer/key-ring'
import { PROFILE_REVOCATION_TOKEN_HEADER } from '@sistemazero/core/multiplayer/profile-revocation'
import {
  ROOM_CLIENT_MESSAGES,
  ROOM_CLOSE_CODES,
} from '@sistemazero/multiplayer-client/room-protocol'
import { createTransportClient } from '@sistemazero/multiplayer-client/transport'
import {
  verifyUpgradeTicket as gatewayVerify,
  type TicketKeys,
} from '../../../api-gateway/src/application/multiplayer/upgrade-ticket'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import {
  RECOVERY_WINDOW_MS,
  type RoomRuntimeStore,
} from '../../src/application/rooms/room-runtime.store'
import type { HostingDecision, HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { jtiHash, SocketAdmission } from '../../src/infrastructure/socket/socket-admission'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'
import { dbTest } from '../helpers/db-test'
import { journalRing } from '../helpers/journal-keys'
import { rawHandshake, refusedHandshake } from '../helpers/raw-handshake'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import { key, publicationRequest } from '../helpers/room-service'
import {
  gatewayProofHeaders,
  INTERNAL_TOKEN,
  manifestFor,
  Player,
  post,
  REVOCATION_TOKEN,
  RegisteredArtifacts,
  type RoomsHarness,
  startRooms,
  ticketClaims,
  until,
  untilAsync,
} from '../helpers/rooms-app'

/**
 * MP-63: a simulação de incidente e de rotação de chave com SALAS VIVAS, no ambiente descartável do
 * CI (Postgres e Redis da execução, kernel qualificado, o serviço de verdade). É o roteiro de
 * `docs/operacao/multiplayer/rotacao-chaves.md` e `incidentes.md` rodado de ponta a ponta:
 *
 * 1. Rotação: o `INTERNAL_API_TOKEN` (chave do bilhete do socket e da prova da borda) e o
 *    `MP_JOURNAL_KEYS` (anel do diário) mudam com a sala jogando. O processo velho sai (queda,
 *    como uma réplica que o Railway troca), o novo retoma a sala com o anel novo + o anterior, quem
 *    joga volta com admissão nova, e o bilhete emitido ANTES da rotação (o aparelho antigo, que
 *    ainda não tinha usado) nunca mais abre o socket, nem reassinado pela borda nova.
 * 2. Incidente: o responsável revoga com a sala jogando. O aviso imediato fecha a sala, e o bilhete
 *    que um aparelho antigo guardava não volta; um pedido de lugar novo também não.
 */

const OLD_TOKEN = 'token-interno-antigo-mp63-000000001'
const NEW_TOKEN = 'token-interno-novo-mp63-0000000000002'
const NOTICE_SLA_MS = 15_000

const cleanups: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

/** O processo A morre: depois disso nada dele chega ao banco (como em `process-recovery`). */
function mortal() {
  const state = { dead: false }
  const wrap = (store: RoomRuntimeStore): RoomRuntimeStore =>
    new Proxy(store, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver)
        if (typeof value !== 'function') return value
        return async (...args: unknown[]) => {
          if (state.dead) throw new Error('o processo caiu')
          return value.apply(target, args)
        }
      },
    })
  return { state, wrap }
}

interface Admission {
  seat: { processId?: string; roomId: string; sessionId: string }
  upgradeTicket: string
}

/** Uma admissão (reserva + bilhete) que o aparelho guarda sem abrir o socket. */
async function keptAdmission(
  harness: RoomsHarness,
  player: Player,
  roomId: string,
  generation: number,
): Promise<Admission> {
  const seat = await player.reserve(roomId, generation)
  if (seat.status !== 201) throw new Error(`reserva recusada: ${seat.body.error?.code}`)
  const connected = await post<Admission>(harness, `/v1/rooms/${roomId}/connect`, player.actor, {
    generation,
    reservationId: seat.body.seat.reservationId,
  })
  if (connected.status !== 201) throw new Error(`conexão recusada: ${connected.body.error?.code}`)
  return connected.body
}

const jtiOf = (ticket: string) => ticketClaims(ticket).jti

async function ticketUsed(rig: MultiplayerRig, ticket: string) {
  const [row] = await rig.db.sql<{ count: number }[]>`
    select count(*)::integer as count from multiplayer.upgrade_ticket_uses
     where jti_hash=${jtiHash(jtiOf(ticket))}`
  return row?.count ?? -1
}

/** O upgrade cru no processo, com a prova da borda assinada pelo token (ou anel, MP-59) dado. */
function upgradeWith(harness: RoomsHarness, admission: Admission, token: TicketKeys) {
  const { seat } = admission
  const headers = Object.entries(gatewayProofHeaders(admission.upgradeTicket, Date.now(), token))
  return rawHandshake(
    Number(new URL(harness.endpoint).port),
    `/${seat.processId}/${seat.roomId}?sessionId=${seat.sessionId}`,
    ['connection: Upgrade', 'upgrade: websocket', ...headers.map(([k, v]) => `${k}: ${v}`)],
  )
}

async function roomRow(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.sql<
    { status: string; generation: number; close_reason: string | null }[]
  >`select status, generation::integer as generation, close_reason
      from multiplayer.rooms where id=${roomId}`
  return row!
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
  const two = new Player(harness)
  for (const player of [host, two]) await player.join(roomId, generation)
  for (const player of [host, two]) player.send(ROOM_CLIENT_MESSAGES.ready)
  await until(() => host.info?.ready.length === 2, 'prontos')
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => host.snapshots.length > 0 && two.snapshots.length > 0, 'partida')
  return { roomId, generation, host, two, binding }
}

dbTest(
  'rotação com a sala jogando: token interno e anel do diário mudam, a sala segue e o bilhete de antes não volta',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    cleanups.push(() => rig.dispose())
    const dir = await mkdtemp(join(tmpdir(), 'mp63-rotacao-'))
    cleanups.push(() => rm(dir, { recursive: true, force: true }))
    const checkpoints = new FileCheckpointStore(dir)
    const fault = mortal()
    const a = await startRooms({
      rig,
      checkpoints,
      wrapRuntimeStore: fault.wrap,
      journalKeys: journalRing('k-old'),
      internalToken: OLD_TOKEN,
    })
    let aStopped = false
    cleanups.push(async () => {
      if (!aStopped) await a.dispose()
    })
    const { roomId, host, two } = await openAndPlay(a)
    // O aparelho antigo da segunda pessoa pegou um bilhete (token antigo) e não usou.
    const kept = await keptAdmission(a, two, roomId, 1)
    expect(await ticketUsed(rig, kept.upgradeTicket)).toBe(0)

    // Rotação: o processo velho sai sem fechar a sala (troca de réplica) e o novo sobe com o token
    // novo e o anel girado (a chave nova cifra; a anterior continua no anel e decifra).
    fault.state.dead = true
    aStopped = true
    await a.dispose()
    rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
    const b = await startRooms({
      rig,
      checkpoints,
      artifacts: new RegisteredArtifacts(),
      journalKeys: `${journalRing('k-new')},${journalRing('k-old')}`,
      internalToken: NEW_TOKEN,
    })
    cleanups.push(() => b.dispose())
    await untilAsync(
      async () => {
        const row = await roomRow(rig, roomId)
        return row.generation === 2 && row.status === 'running'
      },
      'sala retomada no processo novo',
      RECOVERY_WINDOW_MS,
    )
    expect((await roomRow(rig, roomId)).close_reason).toBeNull()

    // Quem joga volta com admissão nova, assinada pelo token novo, no mesmo lugar.
    const [host2, two2] = [new Player(b, host.actor), new Player(b, two.actor)]
    await host2.join(roomId, 2)
    await two2.join(roomId, 2)
    expect([host2.slot, two2.slot]).toEqual([host.slot, two.slot])
    const before = host2.snapshots.length
    await until(() => host2.snapshots.length > before + 3, 'a partida anda no processo novo')

    // O bilhete de antes da rotação não abre o socket: nem com a prova da borda antiga, nem
    // reassinado pela borda nova. E nunca é consumido.
    expect(refusedHandshake(await upgradeWith(b, kept, OLD_TOKEN))).toBe(true)
    expect(refusedHandshake(await upgradeWith(b, kept, NEW_TOKEN))).toBe(true)
    expect(await ticketUsed(rig, kept.upgradeTicket)).toBe(0)
    // Sem depender do prazo de 15 s do bilhete: para uma reserva válida do processo novo, um
    // bilhete ainda no prazo mas assinado pela chave antiga é recusado pela borda nova, e uma borda
    // que ainda não girou (token antigo) não leva ninguém, nem com o bilhete novo.
    const fresh = await keptAdmission(b, new Player(b, two.actor), roomId, 2)
    const claims = JSON.parse(
      Buffer.from(fresh.upgradeTicket.split('.')[0] ?? '', 'base64url').toString('utf8'),
    ) as { sub: string; room: string; gen: number; node: string; sid: string }
    const oldKey: Admission = {
      ...fresh,
      upgradeTicket: new SocketAdmission(OLD_TOKEN).issue({
        jti: randomUUID(),
        sub: claims.sub,
        room: claims.room,
        gen: claims.gen,
        node: claims.node,
        sid: claims.sid,
      }),
    }
    expect(refusedHandshake(await upgradeWith(b, oldKey, NEW_TOKEN))).toBe(true)
    expect(refusedHandshake(await upgradeWith(b, fresh, OLD_TOKEN))).toBe(true)
    expect(await ticketUsed(rig, oldKey.upgradeTicket)).toBe(0)
    expect(await ticketUsed(rig, fresh.upgradeTicket)).toBe(0)

    // O diário depois da rotação sai cifrado pela chave nova.
    await untilAsync(
      async () => {
        const [row] = await rig.db.sql<{ count: number }[]>`
        select count(*)::integer as count from multiplayer.room_checkpoints
         where room_id=${roomId} and generation=2 and key_id='k-new'`
        return (row?.count ?? 0) > 0
      },
      'checkpoint novo na chave nova',
      20_000,
    )
    // A sala continua viva para quem voltou.
    expect(host2.closedWith).toBeNull()
    expect(two2.closedWith).toBeNull()
  },
  180_000,
)

/** MP-59: as chaves do anel do bilhete (32 bytes cada, só de teste). */
const K1 = `k1:${Buffer.alloc(32, 11).toString('base64')}`
const K2 = `k2:${Buffer.alloc(32, 22).toString('base64')}`
/** O anel da borda como ela o lê (`MULTIPLAYER_SOCKET_TICKET_KEYS`); texto cru seria o token. */
function gatewayRing(raw: string) {
  const ring = parseKeyRing(raw, INTERNAL_TOKEN)
  if (!ring) throw new Error('anel de teste')
  return ring
}

/** O processo sai sem fechar a sala e o relógio passa da posse: a próxima réplica retoma. */
async function replaceProcess(
  rig: MultiplayerRig,
  old: { state: { dead: boolean } },
  harness: RoomsHarness,
) {
  old.state.dead = true
  await harness.dispose()
  rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
}

async function untilResumed(rig: MultiplayerRig, roomId: string, generation: number) {
  await untilAsync(
    async () => {
      const row = await roomRow(rig, roomId)
      return row.generation === generation && row.status === 'running'
    },
    `sala retomada na geração ${generation}`,
    RECOVERY_WINDOW_MS,
  )
}

dbTest(
  'MP-59: girar o anel do bilhete com a sala jogando não recusa ninguém; bilhete forjado continua recusado',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    cleanups.push(() => rig.dispose())
    const dir = await mkdtemp(join(tmpdir(), 'mp59-anel-'))
    cleanups.push(() => rm(dir, { recursive: true, force: true }))
    const checkpoints = new FileCheckpointStore(dir)

    // Passo 1 (`k1,k2`: aceita a nova, assina com a de agora) no processo A. Uma réplica da borda
    // ainda no passo anterior (`k1`) leva quem abre e joga; outra já no passo 1 leva a terceira.
    const faultA = mortal()
    const a = await startRooms({
      rig,
      checkpoints,
      wrapRuntimeStore: faultA.wrap,
      ticketKeys: `${K1},${K2}`,
    })
    let aStopped = false
    cleanups.push(async () => {
      if (!aStopped) await a.dispose()
    })
    a.gatewayKeys = gatewayRing(K1)
    const { roomId, host, two } = await openAndPlay(a)
    a.gatewayKeys = gatewayRing(`${K1},${K2}`)
    const three = await new Player(a).join(roomId, 1)
    expect(three.slot).not.toBeNull()

    // Passo 2 (`k2,k1`: assina com a nova): a réplica do serviço é trocada (a sala segue na
    // geração 2). Quem volta passa pela borda ainda no passo 1 e pela borda já no passo 2.
    aStopped = true
    await replaceProcess(rig, faultA, a)
    const faultB = mortal()
    const b = await startRooms({
      rig,
      checkpoints,
      artifacts: new RegisteredArtifacts(),
      wrapRuntimeStore: faultB.wrap,
      ticketKeys: `${K2},${K1}`,
    })
    let bStopped = false
    cleanups.push(async () => {
      if (!bStopped) await b.dispose()
    })
    await untilResumed(rig, roomId, 2)
    b.gatewayKeys = gatewayRing(`${K1},${K2}`)
    const host2 = await new Player(b, host.actor).join(roomId, 2)
    b.gatewayKeys = gatewayRing(`${K2},${K1}`)
    const two2 = await new Player(b, two.actor).join(roomId, 2)
    expect([host2.slot, two2.slot]).toEqual([host.slot, two.slot])
    let seen = host2.snapshots.length
    await until(() => host2.snapshots.length > seen + 3, 'a partida anda no passo 2')

    // Passo 3 (`k2`: a chave antiga sai), depois do prazo do bilhete: outra troca de réplica.
    bStopped = true
    await replaceProcess(rig, faultB, b)
    const c = await startRooms({
      rig,
      checkpoints,
      artifacts: new RegisteredArtifacts(),
      ticketKeys: K2,
    })
    cleanups.push(() => c.dispose())
    await untilResumed(rig, roomId, 3)
    c.gatewayKeys = gatewayRing(`${K2},${K1}`)
    const host3 = await new Player(c, host.actor).join(roomId, 3)
    c.gatewayKeys = gatewayRing(K2)
    const two3 = await new Player(c, two.actor).join(roomId, 3)
    seen = host3.snapshots.length
    await until(() => host3.snapshots.length > seen + 3, 'a partida anda no passo 3')

    // Forjado: para uma reserva válida do processo novo, o bilhete no prazo assinado pela chave
    // que saiu (k1) não passa na borda nem no processo, e nunca é consumido. O bilhete bom da
    // mesma reserva passa na borda do passo 3.
    const fresh = await keptAdmission(c, new Player(c, three.actor), roomId, 3)
    const claims = ticketClaims(fresh.upgradeTicket)
    const k1Ring = parseKeyRing(K1, undefined)
    const k2Ring = parseKeyRing(K2, undefined)
    if (!k1Ring || !k2Ring) throw new Error('anel de teste')
    const forged: Admission = {
      ...fresh,
      upgradeTicket: new SocketAdmission(k1Ring).issue({
        jti: randomUUID(),
        sub: claims.sub,
        room: claims.room,
        gen: claims.gen,
        node: claims.node,
        sid: claims.sid,
      }),
    }
    expect(gatewayVerify(forged.upgradeTicket, k2Ring, Date.now())).toBeNull()
    expect(refusedHandshake(await upgradeWith(c, forged, k2Ring))).toBe(true)
    expect(await ticketUsed(rig, forged.upgradeTicket)).toBe(0)
    expect(gatewayVerify(fresh.upgradeTicket, k2Ring, Date.now())).not.toBeNull()

    // Ninguém que jogava foi recusado nem caiu por causa das chaves.
    expect(host3.closedWith).toBeNull()
    expect(two3.closedWith).toBeNull()
  },
  240_000,
)

/** A regra da equipe com direito vigente e reconferência marcada, que o teste revoga. */
function revocablePolicy() {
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
      recheckAt: new Date(now + 30 * 60_000),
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

dbTest(
  'incidente com a sala jogando: o responsável revoga, a sala fecha pelo aviso e o aparelho antigo não volta',
  async () => {
    const { policy, state } = revocablePolicy()
    const harness = await startRooms({ policy })
    cleanups.push(() => harness.dispose())
    const { roomId, generation, host, two, binding } = await openAndPlay(harness)
    const kept = await keptAdmission(harness, two, roomId, generation)

    // O responsável tirou a permissão (o Members já sabe) e o aviso chega pela rota de verdade.
    state.revoked = true
    const sentAt = performance.now()
    const answer = await fetch(`${harness.endpoint}/internal/v1/revocations`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        [PROFILE_REVOCATION_TOKEN_HEADER]: REVOCATION_TOKEN,
      },
      body: JSON.stringify({
        accountId: null,
        profileIds: [binding.profileId],
        reason: 'parent_controls',
      }),
    })
    expect(answer.status).toBe(200)
    await until(
      () => host.closedWith !== null && two.closedWith !== null,
      'sockets fechados pelo aviso',
      NOTICE_SLA_MS,
    )
    expect(performance.now() - sentAt).toBeLessThan(NOTICE_SLA_MS)
    expect([host.closedWith, two.closedWith]).toEqual([
      ROOM_CLOSE_CODES.ended,
      ROOM_CLOSE_CODES.ended,
    ])
    await untilAsync(
      async () => (await roomRow(harness.rig, roomId)).status === 'closed',
      'sala fechada no banco',
    )
    expect(await roomRow(harness.rig, roomId)).toMatchObject({ close_reason: 'access-ended' })

    // O aparelho antigo tenta o bilhete que guardava: não entra e o bilhete não é consumido.
    const client = createTransportClient(harness.endpoint, {
      headers: gatewayProofHeaders(kept.upgradeTicket, Date.now(), harness.internalToken),
    })
    const outcome = await Promise.race([
      client
        .consumeSeatReservation(kept.seat as Parameters<typeof client.consumeSeatReservation>[0])
        .then(
          async (room) => {
            await room.leave(true).catch(() => undefined)
            return 'entrou'
          },
          () => 'recusado',
        ),
      Bun.sleep(10_000).then(() => 'sem resposta'),
    ])
    expect(outcome).not.toBe('entrou')
    expect(await ticketUsed(harness.rig, kept.upgradeTicket)).toBe(0)
    // Lugar novo na sala fechada também não.
    const again = await two.reserve(roomId, generation)
    expect(again.status).not.toBe(201)

    // A operação acha o encerramento pelo correlationId do evento da sala (incidentes.md).
    const [event] = await harness.rig.db.sql<{ correlation_id: string | null }[]>`
      select correlation_id from multiplayer.room_events
       where room_id=${roomId} and kind='room-access-ended'`
    expect(event?.correlation_id).toMatch(/^[0-9a-f-]{36}$/)
  },
  90_000,
)

dbTest(
  'MP-63: o x-request-id da borda chega ao evento da sala e ao registro do serviço; fora da forma, não',
  async () => {
    const lines: { event: string; details?: Record<string, unknown> }[] = []
    const harness = await startRooms({ log: (event, details) => lines.push({ event, details }) })
    cleanups.push(() => harness.dispose())
    const { roomId, generation, host } = await openAndPlay(harness)

    // Quem hospeda encerra; a borda mandou o id dela (o mesmo do X-Request-Id da resposta).
    const requestId = randomUUID()
    const closed = await post(
      harness,
      `/v1/rooms/${roomId}/close`,
      host.actor,
      { generation },
      { 'x-request-id': requestId },
    )
    expect(closed.status).toBe(200)
    const [event] = await harness.rig.db.sql<{ correlation_id: string }[]>`
      select correlation_id from multiplayer.room_events
       where room_id=${roomId} and kind='room-host-closed'`
    expect(event?.correlation_id).toBe(requestId)
    // O registro do serviço feito no pedido leva o mesmo id.
    expect(lines.some((line) => line.details?.requestId === requestId)).toBe(true)

    // Um id fora da forma não entra em lugar nenhum (nem no registro, nem no evento).
    const other = await openAndPlay(harness)
    const again = await fetch(`${harness.endpoint}/v1/rooms/${other.roomId}/close`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': harness.internalToken,
        'x-auth-user-id': other.host.actor.subjectId,
        'x-auth-user-role': other.host.actor.role,
        'x-auth-user-status': 'active',
        'x-request-id': 'y'.repeat(129),
      },
      body: JSON.stringify({ generation: other.generation }),
    })
    expect(again.status).toBe(200)
    expect(lines.some((line) => String(line.details?.requestId ?? '').startsWith('yyy'))).toBe(
      false,
    )
    const [otherEvent] = await harness.rig.db.sql<{ correlation_id: string }[]>`
      select correlation_id from multiplayer.room_events
       where room_id=${other.roomId} and kind='room-host-closed'`
    expect(otherEvent?.correlation_id).toMatch(/^[0-9a-f-]{36}$/)
  },
  90_000,
)
