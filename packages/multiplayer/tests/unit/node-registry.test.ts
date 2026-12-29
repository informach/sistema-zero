import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { parseKeyRing } from '@sistemazero/core/multiplayer/key-ring'
import {
  type DrainingRoom,
  HandOffRefused,
  NodeDrainService,
} from '../../src/application/operations/drain-node.service'
import { NodeRoutingService } from '../../src/application/operations/node-routing.service'
import type { RoomOwnership } from '../../src/application/rooms/room-runtime.store'
import { NodeHeartbeat } from '../../src/infrastructure/presence/node-heartbeat'
import {
  advertisedNodeAddress,
  type NodeAnnouncement,
  NodeRegistry,
  NodeRouteRefusal,
  type TrustedNodeRoute,
  trustedNodeAddress,
} from '../../src/infrastructure/presence/node-registry'
import { MemoryPresence } from '../helpers/memory-presence'

/**
 * 6.6 (MP-24), sem Redis nem banco: o registro assinado dos nós, o roteamento que confere o banco
 * e o registro juntos, a drenagem e a batida do anúncio. A prova com dois nós e duas bordas de
 * verdade mora em `tests/integration/multi-node.test.ts`.
 */

const SECRET = 'segredo-do-registro-dos-nos-de-teste-0001'
const KERNEL = 'a'.repeat(64)

function clock(start = 1_000_000) {
  let now = start
  return { now: () => now, advance: (ms: number) => (now += ms) }
}

function announcement(overrides: Partial<NodeAnnouncement> = {}): NodeAnnouncement {
  return {
    node: randomUUID(),
    binding: `proc_${randomUUID().slice(0, 8)}`,
    address: 'http://10.0.0.7:3019',
    release: 'r-n',
    kernelHash: KERNEL,
    formats: { checkpoint: 1, journal: 1 },
    state: 'ready',
    rooms: 0,
    capacity: 32,
    ...overrides,
  }
}

function setup() {
  const time = clock()
  const presence = new MemoryPresence(time.now)
  const registry = new NodeRegistry({
    store: presence,
    keys: SECRET,
    allowLoopback: false,
    now: time.now,
  })
  return { time, presence, registry }
}

const reasonOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'resolved',
    (error: unknown) => (error instanceof NodeRouteRefusal ? error.reason : String(error)),
  )

describe('6.6: registro assinado dos nós', () => {
  test('anúncio adulterado, de outra chave, vencido ou com endereço fora da rede privada não vira rota', async () => {
    const { time, presence, registry } = setup()
    const node = announcement()
    await registry.announce(node)
    // Quem escreve no Redis sem o segredo não consegue mandar a borda para outro lugar.
    const stored = JSON.parse(presence.values.get(`binding:${node.binding}`)?.value ?? '{}')
    await presence.put(
      `binding:${node.binding}`,
      JSON.stringify({ ...stored, address: 'http://10.6.6.6:3019' }),
      15_000,
    )
    expect(await reasonOf(registry.resolve(node.binding))).toBe('node-invalid')
    const other = new NodeRegistry({
      store: presence,
      keys: 'outro-segredo-qualquer-com-32-caracteres!!',
      allowLoopback: false,
      now: time.now,
    })
    const forged = announcement({ binding: 'proc_forjado' })
    await other.announce(forged)
    expect(await reasonOf(registry.resolve('proc_forjado'))).toBe('node-invalid')
    // Anúncio com endereço público ou nome de host nem é gravado.
    for (const address of ['http://8.8.8.8:3019', 'http://multiplayer.railway.internal:3019'])
      expect(await reasonOf(registry.announce(announcement({ address })))).toBe('node-not-allowed')
    // Loopback só fora da produção.
    expect(
      await reasonOf(registry.announce(announcement({ address: 'http://127.0.0.1:3019' }))),
    ).toBe('node-not-allowed')
    // Desconhecido e vencido.
    expect(await reasonOf(registry.resolve('proc_ninguem'))).toBe('node-unknown')
    const fresh = announcement()
    await registry.announce(fresh)
    time.advance(registry.ttlMs + 1)
    expect(await reasonOf(registry.resolve(fresh.binding))).toBe('node-unknown')
  })

  test('MP-59: girar o anel das réplicas em passos não esconde nenhum nó; chave de fora não vale', async () => {
    const time = clock()
    const presence = new MemoryPresence(time.now)
    const k1 = `k1:${Buffer.alloc(32, 1).toString('base64')}`
    const k2 = `k2:${Buffer.alloc(32, 2).toString('base64')}`
    const replica = (raw: string | undefined) => {
      const keys = parseKeyRing(raw, SECRET)
      if (!keys) throw new Error('anel')
      return new NodeRegistry({ store: presence, keys, allowLoopback: false, now: time.now })
    }
    // Cada passo vai a todas as réplicas por troca (deploy): por um tempo, réplicas do passo N e
    // do N+1 convivem e precisam se enxergar nos dois sentidos.
    const steps = [undefined, `legado,${k1}`, `${k1},legado`, k1, `${k1},${k2}`, `${k2},${k1}`, k2]
    for (let step = 1; step < steps.length; step++) {
      const old = replica(steps[step - 1])
      const fresh = replica(steps[step])
      const a = announcement()
      const b = announcement()
      await old.announce(a)
      await fresh.announce(b)
      expect((await fresh.resolve(a.binding)).node).toBe(a.node)
      expect((await old.resolve(b.binding)).node).toBe(b.node)
      expect((await fresh.live()).map((route) => route.node).sort()).toEqual(
        [a.node, b.node].sort(),
      )
      await old.withdraw(a)
      await fresh.withdraw(b)
    }
    // Depois do último passo, o anúncio da chave tirada (k1) e o do formato antigo não valem.
    const k1Only = replica(k1)
    const legacyOnly = replica(undefined)
    const after = replica(k2)
    const fromK1 = announcement()
    const fromLegacy = announcement()
    await k1Only.announce(fromK1)
    await legacyOnly.announce(fromLegacy)
    expect(await reasonOf(after.resolve(fromK1.binding))).toBe('node-invalid')
    expect(await reasonOf(after.resolve(fromLegacy.binding))).toBe('node-invalid')
    // kid trocado no anúncio gravado: a assinatura não confere.
    const signed = announcement()
    await after.announce(signed)
    const stored = JSON.parse(presence.values.get(`binding:${signed.binding}`)?.value ?? '{}')
    expect(stored).toMatchObject({ v: 2, kid: 'k2' })
    await presence.put(
      `binding:${signed.binding}`,
      JSON.stringify({ ...stored, kid: 'k1' }),
      15_000,
    )
    expect(await reasonOf(replica(`${k2},${k1}`).resolve(signed.binding))).toBe('node-invalid')
  })

  test('Redis fora do ar: recusa com motivo, nunca rota velha', async () => {
    const { presence, registry } = setup()
    const node = announcement()
    await registry.announce(node)
    expect((await registry.resolve(node.binding)).address).toBe('http://10.0.0.7:3019')
    presence.down = true
    expect(await reasonOf(registry.resolve(node.binding))).toBe('registry-unavailable')
    expect(await reasonOf(registry.resolveNode(node.node))).toBe('registry-unavailable')
    expect(await reasonOf(registry.live())).toBe('registry-unavailable')
    expect(await reasonOf(registry.announce(node))).toBe(
      'PresenceUnavailable: Presença indisponível (put).',
    )
  })

  test('o nó que sai do registro deixa de ser rota na hora; os vivos aparecem com a capacidade anunciada', async () => {
    const { registry } = setup()
    const a = announcement({ rooms: 3 })
    const b = announcement({ address: 'http://[fd12::b]:3019', state: 'draining' })
    await registry.announce(a)
    await registry.announce(b)
    expect((await registry.live()).map((route) => route.node).sort()).toEqual(
      [a.node, b.node].sort(),
    )
    expect((await registry.resolveNode(a.node)).rooms).toBe(3)
    await registry.withdraw(b)
    expect(await reasonOf(registry.resolve(b.binding))).toBe('node-unknown')
    expect((await registry.live()).map((route) => route.node)).toEqual([a.node])
  })

  test('o endereço anunciado: IP privado da interface (auto) ou explícito conferido', () => {
    expect(trustedNodeAddress('http://[fd12::1]:3019', false)).toBe('http://[fd12::1]:3019')
    expect(trustedNodeAddress('http://10.0.0.1:3019/x', false)).toBeNull()
    const v4 = (address: string, internal = false) => ({
      address,
      family: 'IPv4' as const,
      internal,
      netmask: '255.0.0.0',
      mac: '00:00:00:00:00:00',
      cidr: null,
    })
    const v6 = (address: string) => ({
      address,
      family: 'IPv6' as const,
      internal: false,
      netmask: 'ffff::',
      mac: '00:00:00:00:00:00',
      cidr: null,
      scopeid: 0,
    })
    expect(
      advertisedNodeAddress('auto', 3019, false, {
        lo: [v4('127.0.0.1', true)],
        eth0: [v6('fd12:aa::5'), v6('fe80::1')],
      }),
    ).toBe('http://[fd12:aa::5]:3019')
    // IPv4 e IPv6 privados juntos: vale o da rede privada IPv6 (a do Railway).
    expect(
      advertisedNodeAddress('auto', 3019, false, {
        eth0: [v4('10.0.0.1'), v6('fd12::5')],
      }),
    ).toBe('http://[fd12::5]:3019')
    expect(advertisedNodeAddress('auto', 3019, false, { eth0: [v4('10.0.0.1')] })).toBe(
      'http://10.0.0.1:3019',
    )
    expect(() =>
      advertisedNodeAddress('auto', 3019, false, { eth0: [v6('fd12::5'), v6('fd12::6')] }),
    ).toThrow('2 IPs privados')
    expect(() => advertisedNodeAddress('auto', 3019, false, {})).toThrow('0 IPs privados')
    expect(() => advertisedNodeAddress('http://8.8.8.8:3019', 3019, false)).toThrow()
  })
})

describe('6.6: o socket só vai ao dono que o banco e o registro confirmam', () => {
  async function routing(room: Partial<RoomOwnership> | null, self = randomUUID()) {
    const { registry, presence } = setup()
    const owner = announcement()
    await registry.announce(owner)
    const now = new Date(1_000_000)
    const ownership: RoomOwnership | null = room
      ? {
          roomId: randomUUID(),
          processId: owner.node,
          generation: 2,
          status: 'running',
          leaseUntil: new Date(now.getTime() + 10_000),
          kernelHash: KERNEL,
          ...room,
        }
      : null
    const service = new NodeRoutingService({
      store: { ownership: async () => ownership },
      registry,
      self: { node: self, binding: () => 'proc_self' },
      clock: () => now,
    })
    return { service, owner, presence, registry, roomId: ownership?.roomId ?? randomUUID() }
  }

  test('geração velha, sala fechada, sala voltando e binding de outro nó: nenhuma rota', async () => {
    const stale = await routing({})
    expect(
      await stale.service.socketRoute({
        binding: stale.owner.binding,
        roomId: stale.roomId,
        generation: 1,
      }),
    ).toMatchObject({ ok: false, status: 409, reason: 'stale-generation' })
    const closed = await routing({ status: 'closed' })
    expect(
      await closed.service.socketRoute({
        binding: closed.owner.binding,
        roomId: closed.roomId,
        generation: 2,
      }),
    ).toMatchObject({ ok: false, status: 409, reason: 'room-closed' })
    const moving = await routing({ status: 'recovering' })
    expect(
      await moving.service.socketRoute({
        binding: moving.owner.binding,
        roomId: moving.roomId,
        generation: 2,
      }),
    ).toMatchObject({ ok: false, status: 503, reason: 'room-moving' })
    // Depois da eleição, o dono no banco é outro processo: o binding velho (vivo) não leva a ele.
    const moved = await routing({ processId: randomUUID() })
    expect(
      await moved.service.socketRoute({
        binding: moved.owner.binding,
        roomId: moved.roomId,
        generation: 2,
      }),
    ).toMatchObject({ ok: false, status: 409, reason: 'room-moved' })
    // O próprio processo também não é rota de sala que já não é dele.
    expect(
      await moved.service.socketRoute({
        binding: 'proc_self',
        roomId: moved.roomId,
        generation: 2,
      }),
    ).toMatchObject({ ok: false, status: 409, reason: 'room-moved' })
  })

  test('Redis fora: falha fechada com motivo', async () => {
    const down = await routing({})
    down.presence.down = true
    expect(
      await down.service.socketRoute({
        binding: down.owner.binding,
        roomId: down.roomId,
        generation: 2,
      }),
    ).toMatchObject({ ok: false, status: 503, reason: 'registry-unavailable' })
    expect(await down.service.owner(down.roomId)).toMatchObject({
      ok: false,
      reason: 'registry-unavailable',
    })
  })

  test('o dono confirmado vira rota, com o endereço dele, mesmo quando é o próprio processo', async () => {
    const remote = await routing({})
    const decision = await remote.service.socketRoute({
      binding: remote.owner.binding,
      roomId: remote.roomId,
      generation: 2,
    })
    expect(decision.ok && decision.route !== 'self' && decision.route.address).toBe(
      'http://10.0.0.7:3019',
    )
    // Staging, 25/12: o `self` mandava a borda abrir o túnel pelo nome do serviço, que o Railway
    // espalha entre as réplicas: o socket caía em outra réplica e fechava com 4503 por até 40 s.
    // Com várias réplicas (registro), o próprio processo responde com o IP privado dele.
    const self = randomUUID()
    const local = await routing({ processId: self }, self)
    await local.registry.announce(
      announcement({ node: self, binding: 'proc_self', address: 'http://10.0.0.8:3019' }),
    )
    const own = await local.service.socketRoute({
      binding: 'proc_self',
      roomId: local.roomId,
      generation: 2,
    })
    expect(own.ok && own.route !== 'self' && own.route.address).toBe('http://10.0.0.8:3019')
    // O próprio anúncio vencido ou fora (Redis): recusa clara, nunca o nome do serviço ao acaso.
    local.presence.down = true
    expect(
      await local.service.socketRoute({
        binding: 'proc_self',
        roomId: local.roomId,
        generation: 2,
      }),
    ).toMatchObject({ ok: false, status: 503, reason: 'registry-unavailable' })
    local.presence.down = false
    // As rotas HTTP do dono continuam no próprio processo (o encaminhamento é aqui dentro).
    expect(await local.service.owner(local.roomId)).toEqual({ ok: true, owner: 'self' })
    // Uma réplica só (sem registro): o upstream é o próprio processo.
    const single = new NodeRoutingService({
      store: {
        ownership: async () => ({
          roomId: local.roomId,
          processId: self,
          generation: 2,
          status: 'running',
          leaseUntil: new Date(1_000_000 + 10_000),
          kernelHash: KERNEL,
        }),
      },
      registry: null,
      self: { node: self, binding: () => 'proc_self' },
      clock: () => new Date(1_000_000),
    })
    expect(
      await single.socketRoute({ binding: 'proc_self', roomId: local.roomId, generation: 2 }),
    ).toEqual({ ok: true, route: 'self' })
  })
})

describe('6.6: drenagem', () => {
  function peer(overrides: Partial<NodeAnnouncement> = {}): TrustedNodeRoute {
    return { ...announcement(overrides), expiresAt: Number.MAX_SAFE_INTEGER }
  }
  const room = (overrides: Partial<DrainingRoom> = {}): DrainingRoom => ({
    roomId: randomUUID(),
    generation: 1,
    kernelHash: KERNEL,
    ...overrides,
  })

  function drain(input: {
    rooms: DrainingRoom[]
    peers: TrustedNodeRoute[]
    durable?: boolean
    finishAfterPolls?: number
  }) {
    const events: string[] = []
    let open = [...input.rooms]
    let polls = 0
    const time = clock()
    const service = new NodeDrainService({
      nodeId: 'self-node',
      stopAdmissions: async () => {
        events.push('stop')
      },
      rooms: async () => {
        polls++
        if (input.finishAfterPolls !== undefined && polls > input.finishAfterPolls) open = []
        return open
      },
      durable: input.durable ?? true,
      release: async (roomId) => {
        events.push(`release:${roomId}`)
        return true
      },
      peers: async () => input.peers,
      handOff: async (target, drained) => {
        events.push(`handoff:${drained.roomId}:${target.release}`)
        return { status: 'restored', generation: drained.generation + 1 }
      },
      close: async (roomId) => {
        events.push(`close:${roomId}`)
      },
      formats: { checkpoint: 1, journal: 1 },
      graceMs: 2_000,
      pollMs: 500,
      sleep: async (ms) => {
        time.advance(ms)
      },
      now: time.now,
    })
    return { service, events }
  }

  test('para as admissões antes de mexer nas salas; drenar outro nó é recusado', async () => {
    const one = room()
    const { service, events } = drain({ rooms: [one], peers: [peer()] })
    expect(await service.drainNode('outro-no').catch((error: Error) => error.name)).toBe(
      'DrainRefusal',
    )
    expect(events).toEqual([])
    const report = await service.drainNode('self-node')
    expect(events[0]).toBe('stop')
    expect(report.transferred).toEqual([
      { roomId: one.roomId, node: expect.any(String), generation: 2 },
    ])
  })

  test('rollout N/N-1: a sala vai só para nó do mesmo kernel e formatos, de pé e com vaga', async () => {
    const pinned = room({ kernelHash: 'b'.repeat(64) })
    const current = room()
    const { service, events } = drain({
      rooms: [pinned, current],
      peers: [
        peer({ release: 'cheio', capacity: 2, rooms: 2 }),
        peer({ release: 'drenando', state: 'draining' }),
        peer({ release: 'formato-novo', formats: { checkpoint: 2, journal: 1 } }),
        peer({ release: 'n-1', kernelHash: 'b'.repeat(64) }),
        peer({ release: 'n', capacity: 10, rooms: 9 }),
        peer({ release: 'n-folgado', capacity: 10, rooms: 1 }),
      ],
    })
    const report = await service.drainNode('self-node')
    // A sala presa à versão antiga só vai ao nó N-1; a atual, ao nó com mais vaga.
    expect(events).toContain(`handoff:${pinned.roomId}:n-1`)
    expect(events).toContain(`handoff:${current.roomId}:n-folgado`)
    expect(events.some((event) => /cheio|drenando|formato-novo/.test(event))).toBe(false)
    expect(report.transferred.map((item) => item.roomId)).toEqual([pinned.roomId, current.roomId])
  })

  test('sem nó compatível, a posse fica solta para a varredura (nunca convertida nem fechada)', async () => {
    const pinned = room({ kernelHash: 'c'.repeat(64) })
    const { service, events } = drain({ rooms: [pinned], peers: [peer()] })
    const report = await service.drainNode('self-node')
    expect(report).toMatchObject({ released: [pinned.roomId], transferred: [], closed: [] })
    expect(events).toEqual(['stop', `release:${pinned.roomId}`])
  })

  test('o par que recusa a retomada: o log diz o nó, o status e o código; o próximo par tenta', async () => {
    const one = room()
    const logs: { event: string; details?: Record<string, unknown> }[] = []
    const refusing = peer({ release: 'recusa', capacity: 40 })
    const accepting = peer({ release: 'aceita', capacity: 10 })
    const service = new NodeDrainService({
      nodeId: 'self-node',
      stopAdmissions: async () => {},
      rooms: async () => [one],
      durable: true,
      release: async () => true,
      peers: async () => [refusing, accepting],
      handOff: async (target, drained) => {
        if (target === refusing) throw new HandOffRefused(409, 'STALE_GENERATION')
        return { status: 'restored', generation: drained.generation + 1 }
      },
      close: async () => {},
      formats: { checkpoint: 1, journal: 1 },
      graceMs: 0,
      log: (event, details) => logs.push({ event, ...(details ? { details } : {}) }),
    })
    const report = await service.drainNode('self-node')
    expect(logs.find((entry) => entry.event === 'node.drain_handoff_failed')?.details).toEqual({
      roomId: one.roomId,
      node: refusing.node,
      name: 'HandOffRefused',
      status: 409,
      code: 'STALE_GENERATION',
    })
    expect(report.transferred).toEqual([
      { roomId: one.roomId, node: accepting.node, generation: 2 },
    ])
  })

  test('sem durabilidade: as salas seguem até acabar; as que sobram no prazo fecham com motivo', async () => {
    const a = room()
    const finishing = drain({ rooms: [a], peers: [], durable: false, finishAfterPolls: 2 })
    expect(await finishing.service.drainNode('self-node')).toMatchObject({
      finished: [a.roomId],
      closed: [],
    })
    const b = room()
    const stuck = drain({ rooms: [b], peers: [peer()], durable: false })
    expect(await stuck.service.drainNode('self-node')).toMatchObject({
      finished: [],
      closed: [b.roomId],
      transferred: [],
    })
    expect(stuck.events).toEqual(['stop', `close:${b.roomId}`])
  })
})

describe('6.6: o anúncio do nó', () => {
  test('sem anúncio aceito no prazo, o nó não está pronto; volta sozinho e reconstrói a capacidade', async () => {
    const { time, presence, registry } = setup()
    let rooms = 2
    const node = announcement()
    const heartbeat = new NodeHeartbeat({
      registry,
      describe: async (state) => ({ ...node, state, rooms }),
      now: time.now,
      intervalMs: 60_000,
    })
    presence.down = true
    expect(await heartbeat.beat()).toBe(false)
    expect(heartbeat.fresh).toBe(false)
    presence.down = false
    // O Redis voltou vazio (perdeu tudo): a batida reescreve do estado verdadeiro.
    presence.values.clear()
    rooms = 3
    expect(await heartbeat.beat()).toBe(true)
    expect(heartbeat.fresh).toBe(true)
    expect((await registry.resolveNode(node.node)).rooms).toBe(3)
    time.advance(registry.ttlMs)
    expect(heartbeat.fresh).toBe(false)
    await heartbeat.drain()
    expect((await registry.resolveNode(node.node)).state).toBe('draining')
    await heartbeat.stop(node)
    expect(await reasonOf(registry.resolveNode(node.node))).toBe('node-unknown')
  })
})
