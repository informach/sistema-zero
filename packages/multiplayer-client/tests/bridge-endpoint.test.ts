import { expect, test } from 'bun:test'
import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import rules from '../../multiplayer-sim/tests/fixtures/2d-race.json'
import {
  BRIDGE_MAX_SUBSCRIBERS,
  type BridgeHostSink,
  createHostBridge,
  createSandboxBridge,
} from '../src/bridge/endpoint'
import { type BridgeIntent, type BridgePacket, BridgeProtocolError } from '../src/bridge/protocol'
import { fixture } from './support/bridge-fixture'

function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

async function pair(overrides: Partial<BridgeHostSink> = {}) {
  const data = await fixture()
  const ports = new MessageChannel()
  const inputs: BridgeIntent[] = []
  const actions: BridgeIntent[] = []
  const leaves: string[] = []
  const faults: string[] = []
  let clock = 0
  const host = await createHostBridge({
    port: ports.port1,
    context: data.context,
    rules,
    clockMs: () => clock,
    onFault: (fault) => faults.push(fault),
    sink: {
      sendInput: (intent) => inputs.push(intent),
      sendAction: async (intent) => {
        actions.push(intent)
      },
      leave: async (reason) => {
        leaves.push(reason)
      },
      ...overrides,
    },
  })
  const sandbox = await createSandboxBridge({
    port: ports.port2,
    context: data.context,
    rules,
    clockMs: () => clock,
    onFault: (fault) => faults.push(fault),
  })
  return {
    ...data,
    host,
    sandbox,
    inputs,
    actions,
    leaves,
    faults,
    advance: (ms: number) => {
      clock += ms
    },
    async dispose() {
      await host.close()
      sandbox.dispose()
    },
  }
}

const move: BridgeIntent = { action: 'move', values: [1, 0] }
const collect: BridgeIntent = { action: 'collect', values: [20, 0, 1, 0] }

test('descartar a apresentação revoga o canal sem anunciar uma saída voluntária da sala', async () => {
  const p = await pair()
  try {
    p.sandbox.dispose()
    expect(await p.sandbox.closed).toBe('disposed')
    expect(await p.host.closed).toBe('disposed')
    await p.host.close()
    expect(p.leaves).toEqual(['disposed'])
    expect(p.sandbox.bridge.sendInput(move)).toBe(false)
  } finally {
    await p.dispose()
  }
})

test('porta real encaminha só intenções limitadas e confirma encaminhamento, não vitória', async () => {
  const p = await pair()
  try {
    expect(Object.keys(p.sandbox.bridge).sort()).toEqual([
      'leave',
      'sendAction',
      'sendInput',
      'subscribeState',
    ])
    expect(Object.isFrozen(p.sandbox.bridge)).toBe(true)
    expect(p.sandbox.bridge.sendInput(move)).toBe(true)
    expect(await p.sandbox.bridge.sendAction(collect)).toBe(true)
    expect(p.inputs).toEqual([move])
    expect(p.actions).toEqual([collect])
    expect(p.sandbox.bridge.sendInput(collect)).toBe(false)
    expect(await p.sandbox.bridge.sendAction({ action: 'desconhecida', values: [] })).toBe(false)
    await p.sandbox.bridge.leave()
    expect(await p.host.closed).toBe('left')
    expect(await p.sandbox.closed).toBe('left')
    await p.host.close()
    expect(p.leaves).toEqual(['left'])
    expect(p.sandbox.bridge.sendInput(move)).toBe(false)
  } finally {
    await p.dispose()
  }
})

test('uma recusa de encaminhamento continua falsa ao atravessar a porta real', async () => {
  const p = await pair({ sendAction: async () => false })
  try {
    expect(await p.sandbox.bridge.sendAction(collect)).toBe(false)
    expect(p.faults).toEqual([])
    expect(p.sandbox.bridge.sendInput(move)).toBe(true)
  } finally {
    await p.dispose()
  }
})

test('duas pontes em sequência preservam a recusa e uma tentativa posterior continua utilizável', async () => {
  let allow = false
  const outer = await pair({ sendAction: async () => allow })
  const inner = await pair({ sendAction: (intent) => outer.sandbox.bridge.sendAction(intent) })
  try {
    expect(await inner.sandbox.bridge.sendAction(collect)).toBe(false)
    allow = true
    expect(await inner.sandbox.bridge.sendAction(collect)).toBe(true)
    expect(inner.faults).toEqual([])
    expect(outer.faults).toEqual([])
  } finally {
    await inner.dispose()
    await outer.dispose()
  }
})

test('cada observador recebe uma cópia; falha de um não impede consumo nem revela outro privado', async () => {
  const p = await pair()
  const delivered = deferred<ConfirmedSnapshot>()
  try {
    p.sandbox.bridge.subscribeState((snapshot) => {
      // Author JavaScript is not constrained by TypeScript's readonly contract.
      Object.defineProperty(snapshot.privateState, 'entities', { value: [] })
      throw new Error('Exceção da criança')
    })
    p.sandbox.bridge.subscribeState(delivered.resolve)
    expect(p.host.pushState(p.one)).toBe(true)
    const snapshot = await delivered.promise
    expect(snapshot).toEqual(p.one)
    expect(snapshot.privateState.entities.every((entity) => entity.ownerSlot === 1)).toBe(true)
    expect(p.faults).toEqual(['observer'])
    expect(await p.sandbox.bridge.sendAction(collect)).toBe(true)
  } finally {
    await p.dispose()
  }
})

test('assinaturas têm teto, remoção idempotente e descarte durante entrega é terminal', async () => {
  const p = await pair()
  try {
    const unsubscribe = Array.from({ length: BRIDGE_MAX_SUBSCRIBERS }, () =>
      p.sandbox.bridge.subscribeState(() => {}),
    )
    expect(() => p.sandbox.bridge.subscribeState(() => {})).toThrow(BridgeProtocolError)
    unsubscribe[0]?.()
    unsubscribe[0]?.()
    let later = 0
    p.sandbox.bridge.subscribeState(() => p.sandbox.dispose())
    unsubscribe[1]?.()
    p.sandbox.bridge.subscribeState(() => later++)
    p.host.pushState(p.one)
    expect(await p.sandbox.closed).toBe('disposed')
    expect(later).toBe(0)
    expect(() => p.sandbox.bridge.subscribeState(() => {})).toThrow(BridgeProtocolError)
    expect(await p.host.closed).toBe('disposed')
  } finally {
    await p.dispose()
  }
})

test('rajada contínua e rajada de comandos têm limites separados', async () => {
  const p = await pair()
  try {
    for (let i = 0; i < 12; i++) p.sandbox.bridge.sendInput(move)
    const replies = await Promise.all(
      Array.from({ length: 6 }, () => p.sandbox.bridge.sendAction(collect)),
    )
    expect(p.inputs).toHaveLength(10)
    expect(p.actions).toHaveLength(5)
    expect(replies).toEqual([true, true, true, true, true, false])
    p.advance(1000)
    p.sandbox.bridge.sendInput({ ...move, values: [0, 0] })
    expect(await p.sandbox.bridge.sendAction(collect)).toBe(true)
    expect(p.inputs.at(-1)).toEqual({ ...move, values: [0, 0] })
  } finally {
    await p.dispose()
  }
})

test('fechar aborta ações em voo, rejeita pedidos e ignora conclusão atrasada', async () => {
  const called = deferred<AbortSignal>()
  const result = deferred<void>()
  const p = await pair({
    sendAction: async (_intent, signal) => {
      called.resolve(signal)
      await result.promise
    },
  })
  try {
    const reply = p.sandbox.bridge.sendAction(collect)
    // Attach rejection without starting Bun's eager async matcher before closing the host.
    const rejected = reply.then(
      () => null,
      (error: unknown) => error,
    )
    const signal = await called.promise
    await p.host.close('access-ended')
    expect(signal.aborted).toBe(true)
    expect(await rejected).toBeInstanceOf(BridgeProtocolError)
    expect(await p.sandbox.closed).toBe('access-ended')
    result.resolve()
    expect(p.host.pushState(p.one)).toBe(false)
    await p.host.close('parent')
    expect(p.leaves).toEqual(['access-ended'])
  } finally {
    result.resolve()
    await p.dispose()
  }
})

test('falha do transporte encerra a capacidade sem devolver detalhe privado ao programa', async () => {
  const p = await pair({
    sendAction: async () => {
      throw new Error('Credencial privada do host')
    },
  })
  try {
    await expect(p.sandbox.bridge.sendAction(collect)).rejects.toThrow(
      'O canal desta execução não está disponível.',
    )
    expect(await p.sandbox.closed).toBe('transport')
  } finally {
    await p.dispose()
  }
})

async function rawPeer() {
  const data = await fixture()
  const ports = new MessageChannel()
  const messages: BridgePacket[] = []
  let waiting: ((packet: BridgePacket) => void) | undefined
  ports.port2.addEventListener('message', (event) => {
    const packet = data.sandbox.decode(event.data)
    if (waiting) {
      const done = waiting
      waiting = undefined
      done(packet)
    } else messages.push(packet)
  })
  ports.port2.start()
  const inputs: BridgeIntent[] = []
  const host = await createHostBridge({
    port: ports.port1,
    context: data.context,
    rules,
    sink: {
      sendInput: (intent) => inputs.push(intent),
      sendAction: async () => {},
      leave: async () => {},
    },
  })
  return {
    ...data,
    host,
    inputs,
    send: (packet: BridgePacket) => ports.port2.postMessage(data.sandbox.encode(packet)),
    sendRaw: (value: unknown) => ports.port2.postMessage(value),
    next: () => {
      const queued = messages.shift()
      if (queued) return Promise.resolve(queued)
      return new Promise<BridgePacket>((resolve) => {
        if (waiting) throw new Error('Uma leitura por vez')
        waiting = resolve
      })
    },
    async dispose() {
      await host.close()
      ports.port2.close()
    },
  }
}

test('estado usa uma mensagem em voo e só a cópia mais recente à espera', async () => {
  const p = await rawPeer()
  try {
    expect(p.host.pushState(p.one)).toBe(true)
    const first = await p.next()
    expect(first.type).toBe('state')
    for (const snapshot of p.states) expect(p.host.pushState(snapshot)).toBe(true)
    const last = p.states.at(-1)
    if (!last) throw new Error('Faltam estados reais da simulação')
    const mutable = {
      ...last,
      publicState: { ...last.publicState, entities: [...last.publicState.entities] },
    }
    p.host.pushState(mutable)
    mutable.publicState.entities.length = 0
    p.send({ type: 'state-ack', sequence: 1, body: { stateSequence: first.sequence } })
    const next = await p.next()
    expect(next.type).toBe('state')
    expect(next.sequence).toBe(first.sequence + 1)
    if (next.type !== 'state') throw new Error('Não recebeu o estado coalescido')
    expect(next.body.publicState).toEqual(last.publicState)
    expect(next.body.privateState).toEqual(last.privateState)
    const effects = p.states.flatMap((snapshot) => snapshot.effects)
    const outcomes = p.states.flatMap((snapshot) => snapshot.outcomes)
    expect(effects.length).toBeGreaterThan(0)
    expect(outcomes.length).toBeGreaterThan(0)
    expect(next.body.effects).toEqual(effects)
    expect(next.body.outcomes).toEqual(outcomes)
    expect(p.host.pushState(p.one)).toBe(false)
  } finally {
    await p.dispose()
  }
})

test('repetir sequência revoga a porta e não repete o controle', async () => {
  const p = await rawPeer()
  try {
    p.send({ type: 'input', sequence: 1, body: move })
    p.send({ type: 'input', sequence: 1, body: move })
    expect(await p.host.closed).toBe('protocol')
    expect(p.inputs).toEqual([move])
    expect((await p.next()).body).toEqual({ reason: 'protocol' })
  } finally {
    await p.dispose()
  }
})

test('consumo forjado e pacotes sem codec revogam a porta', async () => {
  for (const malformed of [false, true]) {
    const p = await rawPeer()
    try {
      if (malformed) p.sendRaw({ token: 'não é pacote binário' })
      else p.send({ type: 'state-ack', sequence: 1, body: { stateSequence: 1 } })
      expect(await p.host.closed).toBe('protocol')
      expect((await p.next()).type).toBe('closed')
      expect(p.inputs).toHaveLength(0)
    } finally {
      await p.dispose()
    }
  }
})

test('estado de outra vaga revoga a execução antes de enviar dados', async () => {
  const p = await pair()
  try {
    let delivered = 0
    p.sandbox.bridge.subscribeState(() => delivered++)
    expect(p.host.pushState(p.two)).toBe(false)
    expect(await p.sandbox.closed).toBe('protocol')
    expect(delivered).toBe(0)
  } finally {
    await p.dispose()
  }
})

test('abort já ocorrido não abre capacidade nem deixa operação viva', async () => {
  const data = await fixture()
  const ports = new MessageChannel()
  const controller = new AbortController()
  controller.abort()
  let left = 0
  const host = await createHostBridge({
    port: ports.port1,
    context: data.context,
    rules,
    signal: controller.signal,
    sink: {
      sendInput: () => {
        throw new Error('Não pode executar')
      },
      sendAction: async () => {
        throw new Error('Não pode executar')
      },
      leave: async () => {
        left++
      },
    },
  })
  try {
    expect(await host.closed).toBe('disposed')
    await host.close()
    expect(left).toBe(1)
    expect(host.pushState(data.one)).toBe(false)
  } finally {
    ports.port2.close()
  }
})

test('a prévia não enfileira entradas ilimitadas nem mais de 32 comandos pendentes', async () => {
  const results = deferred<void>()
  const received: AbortSignal[] = []
  const p = await pair({
    sendAction: async (_intent, signal) => {
      received.push(signal)
      await results.promise
    },
  })
  try {
    let sent = 0
    for (let n = 0; n < 10_000; n++) if (p.sandbox.bridge.sendInput(move)) sent++
    expect(sent).toBe(10)
    const pending: Promise<unknown>[] = []
    for (let n = 0; n < 32; n++) {
      p.advance(250)
      pending.push(p.sandbox.bridge.sendAction(collect).catch((error: unknown) => error))
    }
    p.advance(250)
    expect(await p.sandbox.bridge.sendAction(collect)).toBe(false)
    p.sandbox.dispose()
    const settled = await Promise.all(pending)
    expect(settled.every((value) => value instanceof BridgeProtocolError)).toBe(true)
    await p.host.closed
    expect(received.every((signal) => signal.aborted)).toBe(true)
  } finally {
    results.resolve()
    await p.dispose()
  }
})

test('prazos reais fecham estado sem consumo, comando sem resposta e limpeza não cooperativa', async () => {
  const stalled = deferred<void>()
  const actionStarted = deferred<AbortSignal>()
  const cleanupStarted = deferred<AbortSignal>()
  const statePeer = await rawPeer()
  const actionPeer = await pair({
    sendAction: async (_intent, signal) => {
      actionStarted.resolve(signal)
      await stalled.promise
    },
    leave: async (_reason, signal) => {
      cleanupStarted.resolve(signal)
      await stalled.promise
    },
  })
  try {
    statePeer.host.pushState(statePeer.one)
    await statePeer.next()
    const action = actionPeer.sandbox.bridge.sendAction(collect).catch((error: unknown) => error)
    const signal = await actionStarted.promise
    const stateClosed = statePeer.host.closed
    expect(await actionPeer.sandbox.closed).toBe('transport')
    expect(await action).toBeInstanceOf(BridgeProtocolError)
    expect(await stateClosed).toBe('transport')
    await actionPeer.host.closed
    expect(signal.aborted).toBe(true)
    const cleanupSignal = await cleanupStarted.promise
    await actionPeer.host.close()
    expect(cleanupSignal.aborted).toBe(true)
    expect(actionPeer.faults).toContain('cleanup')
  } finally {
    stalled.resolve()
    await statePeer.dispose()
    await actionPeer.dispose()
  }
}, 25_000)
