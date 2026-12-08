import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createHmac } from 'node:crypto'
import { createServer } from 'node:net'
import { resolve } from 'node:path'
import {
  ROOM_SERVER_MESSAGES,
  type RoomInfoMessage,
} from '@sistemazero/multiplayer-client/room-protocol'
import {
  createTransportClient,
  type GatewayAdmission,
  joinThroughGateway,
} from '@sistemazero/multiplayer-client/transport'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import type { MultiplayerActor } from '../../src/domain/actor'
import { jtiHash } from '../../src/infrastructure/socket/socket-admission'
import { rawHandshake, refusedHandshake } from '../helpers/raw-handshake'
import { key, teamActor } from '../helpers/room-service'
import {
  INTERNAL_TOKEN,
  manifestFor,
  type RoomsHarness,
  startRooms,
  until,
} from '../helpers/rooms-app'

/**
 * MP-20 de ponta a ponta: duas réplicas do gateway de verdade (processos próprios, config real),
 * o serviço de salas de verdade (outra porta, Postgres e kernel reais) e o SDK pinado pela API
 * pública (`consumeSeatReservation` com `urlBuilder`). Nada de `fetch` no lugar do socket.
 */

const enabled = Boolean(process.env.MP_TEST_DATABASE_URL)
const ORIGIN = 'https://kids.staging.sistemazero.test'
const JWT_SECRET = 'segredo-hs256-de-teste-da-borda-do-multiplayer'
const ISSUER = 'sz-mp-borda'
const AUDIENCE = 'sz-mp-borda'

async function availablePort(): Promise<number> {
  const listener = createServer()
  await new Promise<void>((resolve, reject) => {
    listener.once('error', reject)
    listener.listen(0, '127.0.0.1', () => resolve())
  })
  const address = listener.address()
  await new Promise<void>((resolve) => listener.close(() => resolve()))
  if (!address || typeof address === 'string') throw new Error('Sem porta de teste.')
  return address.port
}

/** JWT HS256 como o Auth emite (sessão regular de conta, sem perfil, suporte ou Kids). */
function jwtFor(actor: MultiplayerActor): string {
  const now = Math.floor(Date.now() / 1000)
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({
      sub: actor.subjectId,
      email: `${actor.subjectId}@equipe.test`,
      firstName: 'Pessoa',
      lastName: 'Teste',
      role: actor.role,
      status: 'active',
      iss: ISSUER,
      aud: AUDIENCE,
      iat: now,
      exp: now + 600,
    }),
  ).toString('base64url')
  const signature = createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url')
  return `${header}.${payload}.${signature}`
}

interface GatewayProcess {
  url: string
  stop(): Promise<void>
}

/**
 * Uma réplica da borda: o `api-gateway` de verdade em outro processo, com o `gateway.config.ts`
 * real e o Multiplayer ligado pelas variáveis do portão. Sai pelo SIGTERM do entrypoint.
 */
async function startGateway(serviceEndpoint: string): Promise<GatewayProcess> {
  const port = await availablePort()
  const child = Bun.spawn([process.execPath, '--no-env-file', 'src/index.ts'], {
    cwd: resolve(import.meta.dir, '../../../api-gateway'),
    // Só o que a config real exige para subir (como o teste de boot do gateway) e o Multiplayer.
    env: {
      NODE_ENV: 'test',
      GATEWAY_CONSUMER_ID: 'gateway',
      GATEWAY_HMAC_SECRET: 'gateway-test-secret-with-32-characters',
      FUNNEL_HMAC_SECRET: 'funnel-test-secret-with-32-characters',
      FUNNEL_INTERNAL_TOKEN: 'funnel-test-token-with-32-characters',
      LOG_LEVEL: 'error',
      PORT: String(port),
      SHUTDOWN_DRAIN_MS: '0',
      JWT_HS256_SECRET: JWT_SECRET,
      JWT_ALGORITHMS: 'HS256',
      JWT_ISSUER: ISSUER,
      JWT_AUDIENCE: AUDIENCE,
      MULTIPLAYER_URL: serviceEndpoint,
      MULTIPLAYER_INTERNAL_TOKEN: INTERNAL_TOKEN,
      MULTIPLAYER_SOCKET_ORIGINS: ORIGIN,
    },
    stdout: 'ignore',
    stderr: 'pipe',
  })
  // O texto do stderr fica pronto quando o processo termina (só é lido na falha do boot).
  const stderrText = new Response(child.stderr).text()
  const failure = async (message: string) => {
    child.kill()
    await child.exited
    return new Error(`${message}: ${await stderrText}`)
  }
  const url = `http://127.0.0.1:${port}`
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw await failure(`a borda não subiu (${child.exitCode})`)
    const ready = await fetch(`${url}/health`).then(
      (response) => response.ok,
      () => false,
    )
    if (ready) break
    await Bun.sleep(100)
  }
  if (Date.now() >= deadline) throw await failure('a borda não respondeu')
  return {
    url,
    async stop() {
      child.kill('SIGTERM')
      await child.exited
    },
  }
}

/** Uma pessoa da equipe falando só com a borda: JWT, HTTP da borda e socket da borda. */
class GatewayPlayer {
  constructor(
    private readonly gatewayUrl: string,
    readonly actor: MultiplayerActor = teamActor(),
  ) {}

  async post<T>(path: string, body: unknown, extra: Record<string, string> = {}) {
    const response = await fetch(`${this.gatewayUrl}${path}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${jwtFor(this.actor)}`,
        'content-type': 'application/json',
        ...extra,
      },
      body: JSON.stringify(body),
    })
    return {
      status: response.status,
      body: (await response.json()) as T & { error?: { code: string } },
    }
  }

  async openRoom(harness: RoomsHarness) {
    const manifest = manifestFor(race2d, harness.kernelHash)
    harness.artifacts.register(manifest.rulesHash, race2d)
    const binding = harness.publications.register(manifest)
    const created = await this.post<{ room: { roomId: string; generation: number } }>(
      '/multiplayer/v1/rooms',
      { publicationId: binding.publicationId },
      { 'idempotency-key': key() },
    )
    if (created.status !== 201) throw new Error(`sala recusada: ${JSON.stringify(created.body)}`)
    return created.body.room
  }

  async admission(roomId: string, generation: number): Promise<GatewayAdmission> {
    const seat = await this.post<{ seat: { reservationId: string } }>(
      `/multiplayer/v1/rooms/${roomId}/seats`,
      { generation },
    )
    if (seat.status !== 201) throw new Error(`lugar recusado: ${JSON.stringify(seat.body)}`)
    const connected = await this.post<GatewayAdmission>(`/multiplayer/v1/rooms/${roomId}/connect`, {
      generation,
      reservationId: seat.body.seat.reservationId,
    })
    if (connected.status !== 201)
      throw new Error(`conexão recusada: ${JSON.stringify(connected.body)}`)
    return connected.body
  }
}

const rejection = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )

describe.skipIf(!enabled)('MP-20: o socket passa pela borda de verdade', () => {
  let harness: RoomsHarness
  let gatewayA: GatewayProcess
  let gatewayB: GatewayProcess

  beforeAll(async () => {
    harness = await startRooms()
    gatewayA = await startGateway(harness.endpoint)
    gatewayB = await startGateway(harness.endpoint)
  }, 120_000)

  afterAll(async () => {
    await gatewayA?.stop()
    await gatewayB?.stop()
    await harness?.dispose()
  }, 60_000)

  async function ticketUses(roomId: string) {
    const [row] = await harness.rig.db.sql<{ count: number }[]>`
      select count(*)::int as count from multiplayer.upgrade_ticket_uses where room_id=${roomId}`
    return row?.count ?? -1
  }

  /** O `jti` do bilhete (a parte 1 é o JSON das claims em base64url). */
  const jtiOf = (ticket: string) =>
    (
      JSON.parse(Buffer.from(ticket.split('.')[0] ?? '', 'base64url').toString('utf8')) as {
        jti: string
      }
    ).jti

  test('um segundo socket não reutiliza o ticket de upgrade', async () => {
    const host = new GatewayPlayer(gatewayA.url)
    const room = await host.openRoom(harness)
    const admission = await host.admission(room.roomId, room.generation)
    const options = { headers: { origin: ORIGIN } }
    const first = await joinThroughGateway(gatewayA.url, admission, options)
    let info: RoomInfoMessage | null = null
    first.onMessage(ROOM_SERVER_MESSAGES.room, (message: RoomInfoMessage) => {
      info = message
    })
    // A reserva do Colyseus (uso único) recusa o segundo socket antes do `onAuth`; o `jti` do
    // banco é a garantia por baixo dela, provada no teste seguinte.
    await expect(joinThroughGateway(gatewayA.url, admission, options)).rejects.toMatchObject({
      code: 'TICKET_INVALID',
    })
    // O processo dono consumiu o jti uma vez; o primeiro socket segue na sala.
    expect(await ticketUses(room.roomId)).toBe(1)
    await until(() => info !== null, 'a sala falou com o primeiro socket')
    await first.leave(true)
  }, 60_000)

  test('o jti já usado é recusado pelo processo dono, mesmo com a reserva de socket intacta', async () => {
    // Revisão da 6.3, achado 2: o teste anterior para no Colyseus. Aqui a reserva de socket é
    // nova e válida, e só o `jti` (já gravado no banco) separa a entrada da recusa. Sem o insert
    // em `upgrade_ticket_uses` no `onAuth`, esta entrada passaria.
    const host = new GatewayPlayer(gatewayA.url)
    const room = await host.openRoom(harness)
    const admission = await host.admission(room.roomId, room.generation)
    const now = Date.now()
    await harness.rig.db.sql`
      insert into multiplayer.upgrade_ticket_uses
        (jti_hash, room_id, generation, profile_id, process_id, consumed_at, expires_at)
      values (${jtiHash(jtiOf(admission.upgradeTicket))}, ${room.roomId}, ${room.generation},
        ${host.actor.subjectId}, ${harness.app.processId}, ${new Date(now).toISOString()}::timestamptz,
        ${new Date(now + 15_000).toISOString()}::timestamptz)`
    await expect(
      joinThroughGateway(gatewayA.url, admission, { headers: { origin: ORIGIN } }),
    ).rejects.toMatchObject({ code: 'TICKET_INVALID' })
    expect(await ticketUses(room.roomId)).toBe(1)
    // O lugar da pessoa no banco não foi tocado: continua reservado.
    const [row] = await harness.rig.db.sql<{ status: string }[]>`
      select status from multiplayer.room_participants
      where room_id=${room.roomId} and profile_id=${host.actor.subjectId}`
    expect(row?.status).toBe('reserved')
  }, 60_000)

  test('handshake sem Upgrade (ou com Upgrade estranho) e sem prova não queima a reserva da pessoa', async () => {
    // Revisão da 6.3, achado 1: o Bun responde 101 só com o Sec-WebSocket-Key, e o Colyseus só
    // chamava o beforeUpgrade com `Upgrade: websocket`. Quem soubesse processId, sala e sessionId
    // queimava a reserva de socket da pessoa legítima.
    const host = new GatewayPlayer(gatewayA.url)
    const room = await host.openRoom(harness)
    const admission = await host.admission(room.roomId, room.generation)
    const { seat } = admission
    if (!seat.processId) throw new Error('reserva sem processId')
    const port = Number(new URL(harness.endpoint).port)
    const path = `/${seat.processId}/${seat.roomId}?sessionId=${seat.sessionId}`
    for (const upgrade of [[], ['connection: Upgrade', 'upgrade: foo']])
      expect(refusedHandshake(await rawHandshake(port, path, upgrade))).toBe(true)
    expect(refusedHandshake(await rawHandshake(port, '/', []))).toBe(true)
    expect(await ticketUses(room.roomId)).toBe(0)
    // A reserva continua valendo pela borda.
    const joined = await joinThroughGateway(gatewayA.url, admission, {
      headers: { origin: ORIGIN },
    })
    expect(await ticketUses(room.roomId)).toBe(1)
    await joined.leave(true)
  }, 60_000)

  test('sem a prova da borda não há ingresso direto no processo dono', async () => {
    const host = new GatewayPlayer(gatewayA.url)
    const room = await host.openRoom(harness)
    const admission = await host.admission(room.roomId, room.generation)
    // O SDK direto no serviço, com a reserva certa: sem prova, sem socket.
    const direct = createTransportClient(harness.endpoint)
    expect(await rejection(direct.consumeSeatReservation(admission.seat))).not.toBeNull()
    // Nem com o token interno cru nem com o bilhete sem a prova assinada.
    const withToken = createTransportClient(harness.endpoint, {
      headers: {
        'x-internal-token': INTERNAL_TOKEN,
        'x-mp-upgrade-ticket': admission.upgradeTicket,
      },
    })
    expect(await rejection(withToken.consumeSeatReservation(admission.seat))).not.toBeNull()
    expect(await ticketUses(room.roomId)).toBe(0)
    // A reserva continua valendo pela borda.
    const joined = await joinThroughGateway(gatewayA.url, admission, {
      headers: { origin: ORIGIN },
    })
    expect(await ticketUses(room.roomId)).toBe(1)
    await joined.leave(true)
  }, 60_000)

  test('origem falsa não abre socket, e a reserva continua para a origem certa', async () => {
    const host = new GatewayPlayer(gatewayA.url)
    const room = await host.openRoom(harness)
    const admission = await host.admission(room.roomId, room.generation)
    const refused = await rejection(
      joinThroughGateway(gatewayA.url, admission, { headers: { origin: 'https://evil.example' } }),
    )
    expect(refused).toMatchObject({ code: 'SERVICE_UNAVAILABLE' })
    expect(await ticketUses(room.roomId)).toBe(0)
    const joined = await joinThroughGateway(gatewayA.url, admission, {
      headers: { origin: ORIGIN },
    })
    await joined.leave(true)
  }, 60_000)

  test('duas réplicas da borda: o bilhete da réplica A vale na réplica B (borda sem estado)', async () => {
    const host = new GatewayPlayer(gatewayA.url)
    const room = await host.openRoom(harness)
    const admission = await host.admission(room.roomId, room.generation)
    const joined = await joinThroughGateway(gatewayB.url, admission, {
      headers: { origin: ORIGIN },
    })
    let info: RoomInfoMessage | null = null
    joined.onMessage(ROOM_SERVER_MESSAGES.room, (message: RoomInfoMessage) => {
      info = message
    })
    await until(() => info !== null, 'a sala falou pela réplica B')
    // O mesmo bilhete, de volta pela réplica A: recusado.
    await expect(
      joinThroughGateway(gatewayA.url, admission, { headers: { origin: ORIGIN } }),
    ).rejects.toMatchObject({ code: 'TICKET_INVALID' })
    expect(await ticketUses(room.roomId)).toBe(1)
    await joined.leave(true)
  }, 60_000)

  test('o WSS não contorna o RBAC: sem JWT da equipe não há bilhete; X-Auth de fora não vale', async () => {
    const host = new GatewayPlayer(gatewayA.url)
    const room = await host.openRoom(harness)
    const seat = await host.post<{ seat: { reservationId: string } }>(
      `/multiplayer/v1/rooms/${room.roomId}/seats`,
      { generation: room.generation },
    )
    expect(seat.status).toBe(201)
    // Quem não é da equipe não chega ao serviço.
    const customer = new GatewayPlayer(gatewayA.url, teamActor('customer'))
    const refused = await customer.post(`/multiplayer/v1/rooms/${room.roomId}/connect`, {
      generation: room.generation,
      reservationId: seat.body.seat.reservationId,
    })
    expect(refused.status).toBe(403)
    // Sem JWT nenhum.
    const anonymous = await fetch(`${gatewayA.url}/multiplayer/v1/rooms/${room.roomId}/connect`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-auth-user-id': host.actor.subjectId },
      body: JSON.stringify({
        generation: room.generation,
        reservationId: seat.body.seat.reservationId,
      }),
    })
    expect(anonymous.status).toBe(401)
    // Outra pessoa da equipe, dizendo ser o anfitrião pelos X-Auth: a borda troca pela identidade
    // do JWT, e a reserva não é dela.
    const other = new GatewayPlayer(gatewayA.url)
    const spoofed = await other.post(
      `/multiplayer/v1/rooms/${room.roomId}/connect`,
      { generation: room.generation, reservationId: seat.body.seat.reservationId },
      {
        'x-auth-user-id': host.actor.subjectId,
        'x-auth-user-role': 'superadmin',
        'x-internal-token': 'forjado',
      },
    )
    expect(spoofed.body.error?.code).toBe('TICKET_INVALID')
  }, 60_000)
})
