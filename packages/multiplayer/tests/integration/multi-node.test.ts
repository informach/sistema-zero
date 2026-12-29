import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  ROOM_CLOSE_CODES,
  ROOM_SERVER_MESSAGES,
  type RoomInfoMessage,
} from '@sistemazero/multiplayer-client/room-protocol'
import {
  type GatewayAdmission,
  joinThroughGateway,
} from '@sistemazero/multiplayer-client/transport'
import type { MultiplayerActor } from '../../src/domain/actor'
import { SocketAdmission } from '../../src/infrastructure/socket/socket-admission'
import {
  availablePort,
  GATEWAY_ORIGIN,
  type GatewayProcess,
  jwtFor,
  memberShellProof,
  startGateway,
} from '../helpers/gateway-process'
import { journalRing } from '../helpers/journal-keys'
import { rawHandshake } from '../helpers/raw-handshake'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import { key, publicationRequest, teamActor } from '../helpers/room-service'
import { INTERNAL_TOKEN, untilAsync } from '../helpers/rooms-app'
import { startSplitBalancer } from '../helpers/split-balancer'

/**
 * 6.6 (MP-24) de ponta a ponta: dois nós do serviço de salas em processos próprios (como duas
 * réplicas), duas bordas de verdade (`api-gateway` com a config real), o mesmo Postgres, o Redis
 * real da presença e o mesmo armazenamento privado da retomada. A borda A só conhece o nó A como
 * upstream e a borda B só o nó B: o que liga a pessoa ao processo dono é o registro, não a sorte
 * do balanceador. O banco é compartilhado: cada teste confere só a própria sala.
 */
const enabled = Boolean(process.env.MP_TEST_DATABASE_URL && process.env.MP_TEST_REDIS_URL)
const NODE_SCRIPT = resolve(import.meta.dir, '../fixtures/multiplayer-node-process.ts')
const REGISTRY_KEY = 'segredo-do-registro-dos-nos-de-teste-0001'
/** MP-59: cada release do ensaio roda um commit (o N e o N-1 do rollout). */
const COMMIT_N = 'a'.repeat(40)
const COMMIT_N_1 = 'b'.repeat(40)
const commitOf = (release: string) => (release === 'n-1' ? COMMIT_N_1 : COMMIT_N)

interface NodeProcess {
  name: string
  url: string
  port: number
  child: {
    kill(signal?: NodeJS.Signals): void
    readonly exited: Promise<number>
    readonly exitCode: number | null
  }
  stderr: Promise<string>
}

interface NodeStatus {
  node: string
  /** MP-63: o mesmo id do `processId` do `app.started`. */
  processId: string
  binding: string | null
  release: string
  commit: string | null
  state: string
  ready: boolean
  rooms: string[]
}

const internal = (extra: Record<string, string> = {}) => ({
  'x-internal-token': INTERNAL_TOKEN,
  ...extra,
})

/** O `nodeBinding` de um nó de pé (o `processId` do Colyseus). */
async function bindingOf(node: NodeProcess): Promise<string> {
  const { binding } = await status(node)
  if (!binding) throw new Error(`o nó ${node.name} ainda não tem binding`)
  return binding
}

async function status(node: NodeProcess): Promise<NodeStatus> {
  const response = await fetch(`${node.url}/internal/v1/node`, { headers: internal() })
  if (!response.ok) throw new Error(`situação do nó ${node.name}: ${response.status}`)
  return (await response.json()) as NodeStatus
}

/** Um jogador da equipe falando só com uma borda (JWT, HTTP da borda e socket da borda). */
class Player {
  readonly actor: MultiplayerActor = teamActor()
  info: RoomInfoMessage | null = null
  closedWith: number | null = null
  room: Awaited<ReturnType<typeof joinThroughGateway>> | null = null

  async post<T>(gateway: GatewayProcess, path: string, body: unknown, extra = {}) {
    const response = await fetch(`${gateway.url}${path}`, {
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

  async create(gateway: GatewayProcess, publicationId: string) {
    const body = { origin: publicationRequest({ publicationId }) }
    const idempotencyKey = key()
    const created = await this.post<{ room: { roomId: string; generation: number } }>(
      gateway,
      '/multiplayer/v1/rooms',
      body,
      {
        'idempotency-key': idempotencyKey,
        ...memberShellProof({
          method: 'POST',
          path: '/multiplayer/v1/rooms',
          body: JSON.stringify(body),
          idempotencyKey,
        }),
      },
    )
    if (created.status !== 201) throw new Error(`sala recusada: ${JSON.stringify(created.body)}`)
    return created.body.room
  }

  /** Lugar e bilhete pela borda; a geração que vale é a que o lugar devolve. */
  async admission(gateway: GatewayProcess, roomId: string, generation: number) {
    const seat = await this.post<{ seat: { reservationId: string; generation: number } }>(
      gateway,
      `/multiplayer/v1/rooms/${roomId}/seats`,
      { generation },
    )
    if (seat.status !== 201) throw new Error(`lugar recusado: ${JSON.stringify(seat.body)}`)
    const current = seat.body.seat.generation
    const connected = await this.post<GatewayAdmission>(
      gateway,
      `/multiplayer/v1/rooms/${roomId}/connect`,
      { generation: current, reservationId: seat.body.seat.reservationId },
    )
    if (connected.status !== 201)
      throw new Error(`conexão recusada: ${JSON.stringify(connected.body)}`)
    return { admission: connected.body, generation: current }
  }

  async join(gateway: GatewayProcess, roomId: string, generation: number) {
    const { admission, generation: current } = await this.admission(gateway, roomId, generation)
    this.info = null
    this.closedWith = null
    const room = await joinThroughGateway(gateway.url, admission, {
      headers: { origin: GATEWAY_ORIGIN },
    })
    room.onMessage(ROOM_SERVER_MESSAGES.room, (message: RoomInfoMessage) => {
      this.info = message
    })
    room.onLeave((code: number) => {
      this.closedWith = code
    })
    this.room = room
    await untilAsync(async () => this.info !== null, 'a sala falou com o jogador', 15_000)
    return { admission, generation: current, claims: claimsOf(admission.upgradeTicket) }
  }
}

/** As claims do bilhete (a parte 1 é o JSON em base64url). */
function claimsOf(ticket: string): { node: string; gen: number; room: string } {
  return JSON.parse(Buffer.from(ticket.split('.')[0] ?? '', 'base64url').toString('utf8'))
}

describe.skipIf(!enabled)('6.6 (MP-24): várias réplicas, roteamento e drenagem', () => {
  let rig: MultiplayerRig
  let checkpointDir: string
  const namespace = `mp_nos_${randomBytes(6).toString('hex')}`
  const publicationId = randomUUID()
  const nodes = new Map<string, NodeProcess>()
  let gatewayA: GatewayProcess
  let gatewayB: GatewayProcess

  async function startNode(
    name: string,
    options: {
      release: string
      redisUrl?: string
      port?: number
      waitReady?: boolean
      clockOffsetMs?: number
    },
  ): Promise<NodeProcess> {
    const port = options.port ?? (await availablePort())
    const child = Bun.spawn([process.execPath, '--no-env-file', NODE_SCRIPT], {
      env: {
        NODE_ENV: 'test',
        PORT: String(port),
        HOST: '127.0.0.1',
        MP_DATABASE_URL: rig.db.databaseUrl,
        DATABASE_POOL_MAX: '4',
        INTERNAL_API_TOKEN: INTERNAL_TOKEN,
        MP_JOURNAL_KEYS: journalRing('k-nos'),
        MP_CHECKPOINT_DIR: checkpointDir,
        MP_REDIS_URL: options.redisUrl ?? process.env.MP_TEST_REDIS_URL ?? '',
        MP_REDIS_NAMESPACE: namespace,
        MP_NODE_REGISTRY_KEY: REGISTRY_KEY,
        MP_NODE_ADDRESS: `http://127.0.0.1:${port}`,
        MP_RELEASE: options.release,
        // MP-59: o commit que o contêiner roda (o Railway injeta no deploy de origem GitHub).
        RAILWAY_GIT_COMMIT_SHA: commitOf(options.release),
        MP_DRAIN_GRACE_MS: '2000',
        MP_TEST_PUBLICATION_ID: publicationId,
        ...(options.clockOffsetMs
          ? { MP_TEST_CLOCK_OFFSET_MS: String(options.clockOffsetMs) }
          : {}),
        PATH: process.env.PATH ?? '',
      },
      stdout: 'ignore',
      stderr: 'pipe',
    })
    const node: NodeProcess = {
      name,
      url: `http://127.0.0.1:${port}`,
      port,
      child,
      stderr: new Response(child.stderr).text(),
    }
    const path = options.waitReady === false ? '/healthz' : '/readyz'
    const deadline = Date.now() + 60_000
    while (Date.now() < deadline) {
      if (child.exitCode !== null)
        throw new Error(`o nó ${name} não subiu (${child.exitCode}): ${await node.stderr}`)
      const up = await fetch(`${node.url}${path}`).then(
        (response) => response.ok,
        () => false,
      )
      if (up) {
        nodes.set(name, node)
        return node
      }
      await Bun.sleep(100)
    }
    child.kill('SIGKILL')
    throw new Error(`o nó ${name} não ficou pronto: ${await node.stderr}`)
  }

  async function stopNode(name: string, signal: 'SIGTERM' | 'SIGKILL') {
    const node = nodes.get(name)
    if (!node) return
    nodes.delete(name)
    node.child.kill(signal)
    await node.child.exited
  }

  /** Quantas salas com este id estão abertas no Colyseus dos nós de pé (tem de ser uma). */
  async function openCopies(roomId: string) {
    let copies = 0
    for (const node of nodes.values())
      copies += (await status(node)).rooms.filter((id) => id === roomId).length
    return copies
  }

  async function row(roomId: string) {
    const [room] = await rig.db.sql<{ generation: number; process_id: string; status: string }[]>`
      select generation::int as generation, process_id, status from multiplayer.rooms
      where id=${roomId}`
    return room
  }

  async function slots(roomId: string) {
    const [counted] = await rig.db.sql<{ count: number }[]>`
      select count(*)::int as count from multiplayer.author_room_slots where room_id=${roomId}`
    return counted?.count ?? -1
  }

  /** Um upgrade cru pela borda com um bilhete assinado como o serviço assina. */
  async function upgradeThrough(
    gateway: GatewayProcess,
    claims: { node: string; room: string; gen: number; sub: string },
  ) {
    const ticket = new SocketAdmission(INTERNAL_TOKEN).issue({
      jti: randomUUID(),
      sub: claims.sub,
      room: claims.room,
      gen: claims.gen,
      node: claims.node,
      sid: `sid_${randomUUID().slice(0, 8)}`,
    })
    const path = `/multiplayer/v1/socket/${claims.node}/${claims.room}?ticket=${encodeURIComponent(ticket)}`
    return rawHandshake(Number(new URL(gateway.url).port), path, [
      'connection: Upgrade',
      'upgrade: websocket',
      `origin: ${GATEWAY_ORIGIN}`,
    ])
  }

  beforeAll(async () => {
    rig = await createMultiplayerRig({ isolatedDatabase: true })
    checkpointDir = await mkdtemp(join(tmpdir(), 'mp-nos-'))
    // Rollout N/N-1: os dois nós rodam releases diferentes com o mesmo kernel. O relógio do nó A
    // fica 1,5 s atrás (réplicas em máquinas diferentes, como na staging de 25/12), dentro dos 2 s
    // que cada nó tolera em relação ao banco.
    const [a, b] = await Promise.all([
      startNode('a', { release: 'n', clockOffsetMs: -1_500 }),
      startNode('b', { release: 'n-1' }),
    ])
    gatewayA = await startGateway(a.url)
    gatewayB = await startGateway(b.url)
  }, 180_000)

  afterAll(async () => {
    await gatewayA?.stop()
    await gatewayB?.stop()
    for (const name of [...nodes.keys()]) await stopNode(name, 'SIGKILL')
    await rig?.dispose()
    if (checkpointDir) await rm(checkpointDir, { recursive: true, force: true })
  }, 60_000)

  test('MP-59: cada nó diz, de dentro do processo, o commit que roda', async () => {
    const a = nodes.get('a')
    const b = nodes.get('b')
    if (!a || !b) throw new Error('nós fora')
    expect((await status(a)).commit).toBe(COMMIT_N)
    expect((await status(b)).commit).toBe(COMMIT_N_1)
  })

  test('MP-63: cada nó diz o processId do app.started, e as réplicas se distinguem por ele', async () => {
    const a = await status(nodes.get('a')!)
    const b = await status(nodes.get('b')!)
    // O mesmo nome do registro `app.started` (que a conferência do deploy lê junto do commit).
    expect(a.processId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    expect(a.processId).toBe(a.node)
    expect(b.processId).toBe(b.node)
    expect(a.processId).not.toBe(b.processId)
  })

  test('a conexão resolve o processo dono, não uma réplica aleatória', async () => {
    const b = nodes.get('b')
    if (!b) throw new Error('nó b fora')
    const host = new Player()
    // A sala nasce no nó B (a borda B só conhece o nó B).
    const room = await host.create(gatewayB, publicationId)
    await host.join(gatewayB, room.roomId, room.generation)
    // Outra pessoa entra pela borda A, cujo único upstream é o nó A.
    const player = new Player()
    const joined = await player.join(gatewayA, room.roomId, room.generation)
    // O bilhete aponta o nó B (o dono) na geração da sala; o socket chegou nele.
    expect(joined.claims.node).toBe(await bindingOf(b))
    expect(joined.claims.gen).toBe(room.generation)
    expect((await row(room.roomId))?.generation).toBe(room.generation)
    expect(await openCopies(room.roomId)).toBe(1)
    expect((await status(b)).rooms).toContain(room.roomId)
    // A resposta externa não expõe endereço interno: nem no corpo da admissão nem no bilhete.
    expect(JSON.stringify(joined.admission).includes(`127.0.0.1:${b.port}`)).toBe(false)
    await player.room?.leave(true)
    await host.room?.leave(true)
    const closed = await host.post(gatewayA, `/multiplayer/v1/rooms/${room.roomId}/close`, {
      generation: room.generation,
    })
    expect(closed.status).toBe(200)
    await untilAsync(async () => (await openCopies(room.roomId)) === 0, 'sala fechada no nó B')
    expect(await slots(room.roomId)).toBe(0)
  }, 120_000)

  test('balanceador que espalha as conexões: o socket vai ao IP do dono, nunca ao nome do serviço', async () => {
    const a = nodes.get('a')
    const b = nodes.get('b')
    if (!a || !b) throw new Error('nós fora')
    // Na staging o upstream da borda é o nome do serviço (`multiplayer.railway.internal`), que o
    // Railway espalha entre as réplicas. O pior caso, fixo: todo HTTP cai no nó B (onde a sala nasce)
    // e todo upgrade de WebSocket cai no nó A. Antes, o dono respondia `self` e a borda abria o túnel
    // pelo balanceador: o socket caía no nó A e fechava com 4503 (staging, 25/12: nove vezes em 41 s).
    const balancer = await startSplitBalancer({ http: b.port, upgrade: a.port })
    const gateway = await startGateway(balancer.url)
    try {
      const host = new Player()
      const room = await host.create(gateway, publicationId)
      // A sala abre no Colyseus do nó B (o `connect` cai no HTTP, que vai a B).
      const joined = await host.join(gateway, room.roomId, room.generation)
      expect((await status(b)).rooms).toContain(room.roomId)
      expect(joined.claims.node).toBe(await bindingOf(b))
      expect(host.closedWith).toBeNull()
      // Nenhum socket passou pelo balanceador: o túnel foi direto ao IP que o dono anunciou.
      expect(balancer.upgrades()).toBe(0)
      expect(await openCopies(room.roomId)).toBe(1)
      await host.room?.leave(true)
      const closed = await host.post(gateway, `/multiplayer/v1/rooms/${room.roomId}/close`, {
        generation: room.generation,
      })
      expect(closed.status).toBe(200)
      await untilAsync(async () => (await openCopies(room.roomId)) === 0, 'sala fechada no nó B')
    } finally {
      await gateway.stop()
      balancer.stop()
    }
  }, 120_000)

  test('Redis indisponível: o nó não fica pronto, não abre sala e recusa rota com motivo', async () => {
    const deadRedis = `redis://127.0.0.1:${await availablePort()}/0`
    const c = await startNode('c', { release: 'n', redisUrl: deadRedis, waitReady: false })
    try {
      expect((await fetch(`${c.url}/readyz`)).status).toBe(503)
      const actor = teamActor()
      const created = await fetch(`${c.url}/v1/rooms`, {
        method: 'POST',
        headers: internal({
          'content-type': 'application/json',
          'idempotency-key': key(),
          'x-auth-user-id': actor.subjectId,
          'x-auth-user-role': actor.role,
          'x-auth-user-status': 'active',
        }),
        body: JSON.stringify({ origin: publicationRequest({ publicationId }) }),
      })
      expect(created.status).toBe(503)
      // A sala de outro nó não vira rota pelo nó sem registro: falha fechada, com motivo.
      const b = nodes.get('b')
      if (!b) throw new Error('nó b fora')
      const host = new Player()
      const room = await host.create(gatewayB, publicationId)
      // A sala aberta no nó B (com socket), para a pergunta chegar ao registro.
      await host.join(gatewayB, room.roomId, room.generation)
      const route = await fetch(`${c.url}/internal/v1/socket-route`, {
        method: 'POST',
        headers: internal({ 'content-type': 'application/json' }),
        body: JSON.stringify({
          binding: await bindingOf(b),
          roomId: room.roomId,
          generation: room.generation,
        }),
      })
      expect(route.status).toBe(503)
      expect(await route.json()).toEqual({
        error: { code: 'SERVICE_UNAVAILABLE', reason: 'registry-unavailable' },
      })
      await host.room?.leave(true)
      await host.post(gatewayB, `/multiplayer/v1/rooms/${room.roomId}/close`, {
        generation: room.generation,
      })
    } finally {
      await stopNode('c', 'SIGKILL')
    }
  }, 120_000)

  test('drenagem e nó reiniciando: a sala passa ao nó N pelo diário, o jogador volta na geração nova e nada fica para trás', async () => {
    const a = nodes.get('a')
    const b = nodes.get('b')
    if (!a || !b) throw new Error('nós fora')
    const host = new Player()
    const room = await host.create(gatewayB, publicationId)
    const first = await host.join(gatewayA, room.roomId, room.generation)
    const oldBinding = first.claims.node
    expect(oldBinding).toBe(await bindingOf(b))
    expect(await slots(room.roomId)).toBe(1)
    // Release: o nó B (N-1) recebe SIGTERM e drena.
    const nodeA = (await status(a)).node
    await stopNode('b', 'SIGTERM')
    const drained = await b.stderr
    expect(drained).toContain('"event":"test.drained"')
    // O caminho planejado (staging, 25/12, falhou): a drenagem entrega a sala ao nó A pelo repasse,
    // com o relógio dele 1,5 s atrás; sem repasse recusado e sem checkpoint depois da soltura.
    const lines = drained
      .split('\n')
      .filter((line) => line.startsWith('{'))
      .map((line) => JSON.parse(line) as { event: string; roomId?: string; report?: unknown })
    expect(lines.find((line) => line.event === 'test.drained')?.report).toMatchObject({
      transferred: [{ roomId: room.roomId, node: nodeA, generation: room.generation + 1 }],
      released: [],
      closed: [],
    })
    expect(
      lines
        .filter((line) => line.roomId === room.roomId)
        .map((line) => line.event)
        .filter((event) => /failed/.test(event)),
    ).toEqual([])
    // O jogador sai com "posse perdida" (não é fim de sala) e a sala já está no nó A, geração nova.
    await untilAsync(async () => host.closedWith === ROOM_CLOSE_CODES.fenced, 'posse perdida')
    // A drenagem pediu a retomada ao nó A (ou a varredura dele chegou antes): a sala abre lá.
    await untilAsync(
      async () => (await status(a)).rooms.includes(room.roomId),
      'sala aberta no nó A',
      30_000,
    )
    const moved = await row(room.roomId)
    expect(moved?.generation).toBe(room.generation + 1)
    expect(moved?.status === 'lobby' || moved?.status === 'running').toBe(true)
    // Sem rota fantasma: o bilhete do nó velho não abre socket em lugar nenhum, nem na geração
    // velha nem na nova.
    for (const gen of [room.generation, room.generation + 1]) {
      const attempt = await upgradeThrough(gatewayA, {
        node: oldBinding,
        room: room.roomId,
        gen,
        sub: host.actor.subjectId,
      })
      expect({ gen, upgraded: attempt.status === 101 }).toEqual({ gen, upgraded: false })
    }
    // O jogador pede admissão com a geração que conhecia e descobre a nova; o socket vai ao nó A.
    const back = await host.join(gatewayA, room.roomId, room.generation)
    expect(back.generation).toBe(room.generation + 1)
    expect(back.claims.node).toBe(await bindingOf(a))
    expect(await openCopies(room.roomId)).toBe(1)
    expect(await slots(room.roomId)).toBe(1)
    // O nó B volta (processo novo, binding novo) e se anuncia do zero: capacidade livre do que
    // existe, nenhuma sala herdada.
    const restarted = await startNode('b', { release: 'n', port: b.port })
    const fresh = await status(restarted)
    expect(fresh.binding).not.toBe(oldBinding)
    expect(fresh.rooms).toEqual([])
    expect(fresh.ready).toBe(true)
    await host.room?.leave(true)
    const closed = await host.post(gatewayB, `/multiplayer/v1/rooms/${room.roomId}/close`, {
      generation: back.generation,
    })
    expect(closed.status).toBe(200)
    await untilAsync(async () => (await openCopies(room.roomId)) === 0, 'sala fechada no nó A')
    expect(await slots(room.roomId)).toBe(0)
  }, 180_000)

  test('desligamento forçado: outro nó retoma, a borda não guarda rota velha e o slot não vaza', async () => {
    const a = nodes.get('a')
    const b = nodes.get('b')
    if (!a || !b) throw new Error('nós fora')
    const host = new Player()
    const room = await host.create(gatewayB, publicationId)
    const joined = await host.join(gatewayA, room.roomId, room.generation)
    const oldBinding = joined.claims.node
    // Sem drenagem nenhuma (SIGKILL, como o Railway depois do prazo).
    await stopNode('b', 'SIGKILL')
    await untilAsync(async () => host.closedWith !== null, 'túnel fechado')
    // A posse vence e a varredura do nó A elege a sala com geração nova.
    await untilAsync(
      async () => (await row(room.roomId))?.generation === room.generation + 1,
      'retomada no nó A',
      60_000,
    )
    await untilAsync(
      async () => (await status(a)).rooms.includes(room.roomId),
      'sala aberta no nó A',
      30_000,
    )
    const attempt = await upgradeThrough(gatewayA, {
      node: oldBinding,
      room: room.roomId,
      gen: room.generation + 1,
      sub: host.actor.subjectId,
    })
    expect(attempt.status === 101).toBe(false)
    const back = await host.join(gatewayA, room.roomId, room.generation)
    expect(back.generation).toBe(room.generation + 1)
    expect(await openCopies(room.roomId)).toBe(1)
    expect(await slots(room.roomId)).toBe(1)
    await host.room?.leave(true)
    const closed = await host.post(gatewayA, `/multiplayer/v1/rooms/${room.roomId}/close`, {
      generation: back.generation,
    })
    expect(closed.status).toBe(200)
    expect(await slots(room.roomId)).toBe(0)
  }, 180_000)
})
