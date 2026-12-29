import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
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

/**
 * MP-17 em duas réplicas de verdade: dois nós do serviço em processos próprios, duas bordas reais
 * (a borda A só conhece o nó A; a B, o nó B), o mesmo Postgres, o Redis da presença e o mesmo
 * armazenamento da retomada. O nó A morre (SIGKILL, sem drenagem) DEPOIS de cada etapa da reserva:
 * criar a sala, reservar o lugar, receber o bilhete, consumir o socket e a sala com quatro. Em
 * todas, a compensação (a sala só reservada vence; a aberta volta no nó B com geração nova) não
 * deixa quinto jogador, quarta sala do autor nem lugar ou vaga presos. E vinte criações
 * concorrentes, metade por cada borda, ocupam só as três salas do autor.
 */
const enabled = Boolean(process.env.MP_TEST_DATABASE_URL && process.env.MP_TEST_REDIS_URL)
const NODE_SCRIPT = resolve(import.meta.dir, '../fixtures/multiplayer-node-process.ts')
const REGISTRY_KEY = 'segredo-do-registro-dos-nos-de-teste-mp17'
/** A sala só reservada vence em 30 s sem dono; a varredura roda a cada 5 s. */
const RESERVED_ROOM_EXPIRY_MS = 30_000

interface NodeProcess {
  name: string
  url: string
  port: number
  child: { kill(signal?: NodeJS.Signals): void; readonly exited: Promise<number> }
}

/** Uma pessoa da equipe falando só por uma borda (JWT, HTTP e socket da borda). */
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

  /** O pedido de criação pela borda, com a prova do BFF (sem lançar: o teste lê a resposta). */
  createRequest(gateway: GatewayProcess, publicationId: string) {
    const body = { origin: publicationRequest({ publicationId }) }
    const idempotencyKey = key()
    return this.post<{ room: { roomId: string; generation: number } }>(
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
  }

  async create(gateway: GatewayProcess, publicationId: string) {
    const created = await this.createRequest(gateway, publicationId)
    if (created.status !== 201) throw new Error(`sala recusada: ${JSON.stringify(created.body)}`)
    return created.body.room
  }

  seat(gateway: GatewayProcess, roomId: string, generation: number) {
    return this.post<{ seat: { reservationId: string; generation: number; playerSlot: number } }>(
      gateway,
      `/multiplayer/v1/rooms/${roomId}/seats`,
      { generation },
    )
  }

  /** Lugar e bilhete pela borda; a geração que vale é a que o lugar devolve. */
  async admission(gateway: GatewayProcess, roomId: string, generation: number) {
    const seat = await this.seat(gateway, roomId, generation)
    if (seat.status !== 201) throw new Error(`lugar recusado: ${JSON.stringify(seat.body)}`)
    const current = seat.body.seat.generation
    const connected = await this.post<GatewayAdmission>(
      gateway,
      `/multiplayer/v1/rooms/${roomId}/connect`,
      { generation: current, reservationId: seat.body.seat.reservationId },
    )
    if (connected.status !== 201)
      throw new Error(`conexão recusada: ${JSON.stringify(connected.body)}`)
    return {
      admission: connected.body,
      generation: current,
      slot: seat.body.seat.playerSlot,
    }
  }

  async join(gateway: GatewayProcess, roomId: string, generation: number) {
    const admitted = await this.admission(gateway, roomId, generation)
    this.info = null
    this.closedWith = null
    const room = await joinThroughGateway(gateway.url, admitted.admission, {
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
    return { ...admitted, claims: claimsOf(admitted.admission.upgradeTicket) }
  }
}

/** As claims do bilhete (a parte 1 é o JSON em base64url). */
function claimsOf(ticket: string): { node: string; gen: number; room: string; sub: string } {
  return JSON.parse(Buffer.from(ticket.split('.')[0] ?? '', 'base64url').toString('utf8'))
}

describe.skipIf(!enabled)('MP-17: reserva em duas réplicas, com queda entre cada etapa', () => {
  let rig: MultiplayerRig
  let checkpointDir: string
  const namespace = `mp_reserva_${randomBytes(6).toString('hex')}`
  const publicationId = randomUUID()
  /** O mesmo autor nos dois nós: a cota de três salas é dele. */
  const author = randomUUID()
  const nodes = new Map<string, NodeProcess>()
  let portA = 0
  let gatewayA: GatewayProcess
  let gatewayB: GatewayProcess

  async function startNode(name: string, port: number): Promise<NodeProcess> {
    const child = Bun.spawn([process.execPath, '--no-env-file', NODE_SCRIPT], {
      env: {
        NODE_ENV: 'test',
        PORT: String(port),
        HOST: '127.0.0.1',
        MP_DATABASE_URL: rig.db.databaseUrl,
        DATABASE_POOL_MAX: '4',
        INTERNAL_API_TOKEN: INTERNAL_TOKEN,
        MP_JOURNAL_KEYS: journalRing('k-mp17'),
        MP_CHECKPOINT_DIR: checkpointDir,
        MP_REDIS_URL: process.env.MP_TEST_REDIS_URL ?? '',
        MP_REDIS_NAMESPACE: namespace,
        MP_NODE_REGISTRY_KEY: REGISTRY_KEY,
        MP_NODE_ADDRESS: `http://127.0.0.1:${port}`,
        MP_RELEASE: 'n',
        MP_DRAIN_GRACE_MS: '2000',
        MP_TEST_PUBLICATION_ID: publicationId,
        MP_TEST_PUBLICATION_AUTHOR: author,
        PATH: process.env.PATH ?? '',
      },
      stdout: 'ignore',
      stderr: 'ignore',
    })
    const node: NodeProcess = { name, url: `http://127.0.0.1:${port}`, port, child }
    const deadline = Date.now() + 60_000
    while (Date.now() < deadline) {
      const ready = await fetch(`${node.url}/readyz`).then(
        (response) => response.ok,
        () => false,
      )
      if (ready) {
        nodes.set(name, node)
        return node
      }
      await Bun.sleep(100)
    }
    child.kill('SIGKILL')
    throw new Error(`o nó ${name} não ficou pronto`)
  }

  /** O nó A morre sem drenagem nenhuma (como o Railway depois do prazo). */
  async function killA() {
    const node = nodes.get('a')
    if (!node) throw new Error('nó A fora')
    nodes.delete('a')
    node.child.kill('SIGKILL')
    await node.child.exited
  }

  /** O nó A volta (processo novo, mesmo endereço): duas réplicas para o próximo caso. */
  async function reviveA() {
    if (!nodes.has('a')) await startNode('a', portA)
  }

  async function row(roomId: string) {
    const [room] = await rig.db.sql<{ generation: number; status: string }[]>`
      select generation::int as generation, status from multiplayer.rooms where id=${roomId}`
    if (!room) throw new Error('sala sumiu do banco')
    return room
  }

  /** O que a sala ainda segura: slot do autor, vaga de anfitrião e lugares ativos. */
  async function held(roomId: string) {
    const [counts] = await rig.db.sql<{ slots: number; leases: number; seats: number }[]>`
      select
        (select count(*)::int from multiplayer.author_room_slots where room_id=${roomId}) as slots,
        (select count(*)::int from multiplayer.host_room_leases where room_id=${roomId}) as leases,
        (select count(*)::int from multiplayer.room_participants
          where room_id=${roomId} and status <> 'left') as seats`
    if (!counts) throw new Error('contagem vazia')
    return counts
  }

  /** As salas do autor que ainda ocupam um slot (o teto é três). */
  async function authorSlots() {
    const [counted] = await rig.db.sql<{ count: number }[]>`
      select count(*)::int as count from multiplayer.author_room_slots
       where profile_id=${author} and room_id is not null`
    return counted?.count ?? -1
  }

  async function close(player: Player, roomId: string, generation: number) {
    const closed = await player.post(gatewayB, `/multiplayer/v1/rooms/${roomId}/close`, {
      generation,
    })
    expect(closed.status).toBe(200)
    await untilAsync(async () => (await held(roomId)).slots === 0, 'slot devolvido')
  }

  /** A sala reservada (sem processo dono) vence e devolve tudo, pela varredura do nó B. */
  async function expectCompensated(roomId: string) {
    await untilAsync(
      async () => (await row(roomId)).status === 'closed',
      'sala reservada vencida e fechada',
      RESERVED_ROOM_EXPIRY_MS + 30_000,
    )
    await untilAsync(async () => (await held(roomId)).leases === 0, 'vaga devolvida')
    expect(await held(roomId)).toEqual({ slots: 0, leases: 0, seats: 0 })
  }

  /** A sala aberta volta no nó B com geração nova (a posse do A venceu). */
  async function expectRecoveredOnB(roomId: string, generation: number) {
    await untilAsync(
      async () => {
        const current = await row(roomId)
        return current.generation === generation + 1 && current.status !== 'recovering'
      },
      'sala retomada no nó B',
      90_000,
    )
    expect(['lobby', 'running']).toContain((await row(roomId)).status)
  }

  /** Um upgrade cru pela borda com o bilhete antigo (o do nó morto ou de outra geração). */
  function upgradeThrough(
    gateway: GatewayProcess,
    ticket: string,
    claims: { node: string; room: string },
  ) {
    const path = `/multiplayer/v1/socket/${claims.node}/${claims.room}?ticket=${encodeURIComponent(ticket)}`
    return rawHandshake(Number(new URL(gateway.url).port), path, [
      'connection: Upgrade',
      'upgrade: websocket',
      `origin: ${GATEWAY_ORIGIN}`,
    ])
  }

  beforeAll(async () => {
    rig = await createMultiplayerRig({ isolatedDatabase: true })
    checkpointDir = await mkdtemp(join(tmpdir(), 'mp-reserva-'))
    portA = await availablePort()
    const [a, b] = await Promise.all([startNode('a', portA), startNode('b', await availablePort())])
    gatewayA = await startGateway(a.url)
    gatewayB = await startGateway(b.url)
  }, 180_000)

  afterAll(async () => {
    await gatewayA?.stop()
    await gatewayB?.stop()
    for (const node of nodes.values()) {
      node.child.kill('SIGKILL')
      await node.child.exited
    }
    await rig?.dispose()
    if (checkpointDir) await rm(checkpointDir, { recursive: true, force: true })
  }, 60_000)

  test('vinte criações concorrentes, metade por cada borda, ocupam só as três salas do autor', async () => {
    const players = Array.from({ length: 20 }, () => new Player())
    const results = await Promise.all(
      players.map((player, n) => player.createRequest(n % 2 ? gatewayB : gatewayA, publicationId)),
    )
    const created = results.filter((result) => result.status === 201)
    expect(created).toHaveLength(3)
    expect(
      results
        .filter((result) => result.status !== 201)
        .map((result) => result.body.error?.code)
        .every((code) => code === 'AUTHOR_ROOM_LIMIT'),
    ).toBe(true)
    expect(await authorSlots()).toBe(3)
    for (const [n, result] of results.entries())
      if (result.status === 201) {
        const { roomId, generation } = result.body.room
        await close(players[n]!, roomId, generation)
      }
    expect(await authorSlots()).toBe(0)
  }, 120_000)

  test('queda depois de criar: a sala só reservada vence e devolve slot e vaga', async () => {
    await reviveA()
    const host = new Player()
    const room = await host.create(gatewayA, publicationId)
    expect((await row(room.roomId)).status).toBe('reserved')
    await killA()
    await expectCompensated(room.roomId)
    // Quem hospedava abre outra sala (a vaga de anfitrião não ficou presa).
    const again = await host.create(gatewayB, publicationId)
    await close(host, again.roomId, again.generation)
    expect(await authorSlots()).toBe(0)
  }, 150_000)

  test('queda depois de reservar o lugar: lugar e sala vencem juntos, nada fica preso', async () => {
    await reviveA()
    const host = new Player()
    const guest = new Player()
    const room = await host.create(gatewayA, publicationId)
    const seat = await guest.seat(gatewayA, room.roomId, room.generation)
    expect(seat.status).toBe(201)
    expect((await held(room.roomId)).seats).toBe(1)
    await killA()
    await expectCompensated(room.roomId)
    expect(await authorSlots()).toBe(0)
  }, 150_000)

  test('queda depois do bilhete: a sala volta no nó B com geração nova; o bilhete velho não abre socket', async () => {
    await reviveA()
    const host = new Player()
    const room = await host.create(gatewayA, publicationId)
    const old = await host.admission(gatewayA, room.roomId, room.generation)
    const oldClaims = claimsOf(old.admission.upgradeTicket)
    await killA()
    await expectRecoveredOnB(room.roomId, room.generation)
    // O bilhete do nó morto (e da geração velha) não abre socket em lugar nenhum.
    const attempt = await upgradeThrough(gatewayB, old.admission.upgradeTicket, oldClaims)
    expect(attempt.status === 101 && attempt.closeCode === null).toBe(false)
    // Nem um bilhete forjado para o nó morto com a geração nova.
    const forged = new SocketAdmission(INTERNAL_TOKEN).issue({
      jti: randomUUID(),
      sub: host.actor.subjectId,
      room: room.roomId,
      gen: room.generation + 1,
      node: oldClaims.node,
      sid: `sid_${randomUUID().slice(0, 8)}`,
    })
    const ghost = await upgradeThrough(gatewayB, forged, oldClaims)
    expect(ghost.status === 101 && ghost.closeCode === null).toBe(false)
    // Quem tinha o lugar volta com admissão nova, no mesmo lugar, pelo nó B.
    const back = await host.join(gatewayB, room.roomId, room.generation)
    expect(back.generation).toBe(room.generation + 1)
    expect(back.slot).toBe(old.slot)
    expect(await held(room.roomId)).toMatchObject({ slots: 1, leases: 1, seats: 1 })
    await host.room?.leave(true)
    await close(host, room.roomId, back.generation)
  }, 180_000)

  test('queda com quatro na sala: os quatro voltam aos mesmos lugares no nó B e o quinto é recusado', async () => {
    await reviveA()
    const players = [new Player(), new Player(), new Player(), new Player()]
    const [host] = players as [Player, ...Player[]]
    const room = await host.create(gatewayA, publicationId)
    const slots: number[] = []
    // Dois entram pela borda A e dois pela B (a borda B repassa ao nó dono, o A).
    for (const [n, player] of players.entries()) {
      const joined = await player.join(n < 2 ? gatewayA : gatewayB, room.roomId, room.generation)
      slots.push(joined.slot)
    }
    expect([...slots].sort()).toEqual([1, 2, 3, 4])
    expect((await held(room.roomId)).seats).toBe(4)
    await killA()
    await untilAsync(
      async () => players.every((player) => player.closedWith !== null),
      'os sockets caíram com o nó',
      30_000,
    )
    await expectRecoveredOnB(room.roomId, room.generation)
    const backSlots: number[] = []
    for (const player of players)
      backSlots.push((await player.join(gatewayB, room.roomId, room.generation)).slot)
    expect(backSlots).toEqual(slots)
    const fifth = new Player()
    const refused = await fifth.seat(gatewayB, room.roomId, room.generation + 1)
    expect(refused.body.error?.code).toBe('PLAYER_LIMIT')
    expect(await held(room.roomId)).toEqual({ slots: 1, leases: 1, seats: 4 })
    // Quem abriu encerra com todos dentro (saindo antes, a vez de anfitrião passaria a outro).
    await close(host, room.roomId, room.generation + 1)
    expect(await authorSlots()).toBe(0)
  }, 240_000)
})
