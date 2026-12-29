import { describe, expect, test } from 'bun:test'
import {
  type ConfirmedSnapshot,
  canonicalRulesBytes,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import {
  type BridgeCloseReason,
  BridgeProtocolError,
  type HostBridge,
} from '@sistemazero/multiplayer-client/bridge'
import type {
  HostCloseReason,
  HostSession,
  HostSessionBridge,
} from '@sistemazero/multiplayer-client/host'
import {
  COMMITTED_KERNEL_FILE,
  COMMITTED_KERNEL_HASH,
} from '@sistemazero/multiplayer-sim/committed-kernel'
import { createRecipientSnapshot } from '../../../../../multiplayer-sim/src/recipient'
import { createSimulation } from '../../../../../multiplayer-sim/src/session'
import race from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { createOnlineMultiplayerExecution } from './onlineExecution'

const checked = validateRules(race)
if (!checked.ok) throw new Error('regras da fixture inválidas')
const rulesHash = sha256Hex(canonicalRulesBytes(checked.value))
const SIMULATION = 'a0000000-0000-4000-8000-000000000064'

/**
 * Estados confirmados de verdade: o kernel versionado no repositório (o mesmo que o serviço e a
 * sala local rodam), com a projeção de cada destinatário.
 */
const kernelBytes = new Uint8Array(
  await Bun.file(
    new URL(`../../../../../multiplayer-sim/kernel/${COMMITTED_KERNEL_FILE}`, import.meta.url),
  ).arrayBuffer(),
)
const simulation = await createSimulation({
  rules: race,
  kernelBytes,
  kernelHash: COMMITTED_KERNEL_HASH,
  simulationId: SIMULATION,
  seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
  players: [1, 2, 3, 4],
  hostSlot: 1,
})
const ticks = Array.from({ length: 4 }, () => simulation.step([], []))
simulation.dispose()

function snapshot(options: { tick?: number; slot?: 1 | 2 } = {}): ConfirmedSnapshot {
  return createRecipientSnapshot(ticks[options.tick ?? 0]!, {
    simulationId: SIMULATION,
    processGeneration: 1,
    playerSlot: options.slot ?? 1,
    seatEpoch: 1,
    kernelHash: COMMITTED_KERNEL_HASH,
    rulesHash,
  })
}

/** Uma sessão online de mentira, com a mesma superfície da de verdade. */
function fakeSession(initial: ConfirmedSnapshot | null = snapshot()) {
  let latest = initial
  const listeners = new Set<(state: ConfirmedSnapshot) => void>()
  let resolveClosed: (reason: HostCloseReason) => void = () => {}
  const closed = new Promise<HostCloseReason>((resolve) => {
    resolveClosed = resolve
  })
  const inputs: unknown[] = []
  const actions: unknown[] = []
  let left = 0
  let forward = true
  const bridge: HostSessionBridge = {
    sendInput(intent) {
      inputs.push(intent)
      return forward
    },
    async sendAction(intent) {
      actions.push(intent)
      return forward
    },
    subscribeState(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async leave() {
      left++
      resolveClosed('left')
    },
  }
  const session: HostSession = {
    bridge,
    get info() {
      return null
    },
    get latest() {
      return latest
    },
    get status() {
      return 'connected' as const
    },
    get lastRefusal() {
      return null
    },
    subscribe: () => () => {},
    control: () => true,
    react: () => true,
    subscribeReactions: () => () => {},
    closed,
    async close() {
      left++
      resolveClosed('left')
    },
  }
  return {
    session,
    inputs,
    actions,
    get left() {
      return left
    },
    refuseForwarding() {
      forward = false
    },
    push(state: ConfirmedSnapshot) {
      latest = state
      for (const listener of [...listeners]) listener(state)
    },
    end(reason: HostCloseReason) {
      resolveClosed(reason)
    },
  }
}

/** O tick de um estado que a ponte recebeu (a ponte recebe `unknown`). */
function tickOf(state: unknown): number | null {
  if (!state || typeof state !== 'object' || !('publicState' in state)) return null
  const publicState = state.publicState
  return publicState && typeof publicState === 'object' && 'tick' in publicState
    ? Number(publicState.tick)
    : null
}

function recordingHost() {
  const pushed: unknown[] = []
  let resolveClosed: (reason: BridgeCloseReason) => void = () => {}
  const host: HostBridge & { ticks(): (number | null)[] } = {
    ticks: () => pushed.map(tickOf),
    pushState(state) {
      pushed.push(state)
      return true
    },
    async close(reason = 'disposed') {
      resolveClosed(reason)
    },
    closed: new Promise<BridgeCloseReason>((resolve) => {
      resolveClosed = resolve
    }),
  }
  return host
}

const signal = () => new AbortController().signal

describe('execução online: a mesma interface da sala local, pela sala do servidor', () => {
  test('sem estado confirmado da rodada, não há execução', async () => {
    const fake = fakeSession(null)
    await expect(
      createOnlineMultiplayerExecution({ session: fake.session, rules: race, signal: signal() }),
    ).rejects.toBeInstanceOf(BridgeProtocolError)
  })

  test('regras que não são as da sala são recusadas antes de qualquer envio', async () => {
    const fake = fakeSession(snapshot())
    const other = structuredClone(race) as { entities: unknown[] }
    other.entities = other.entities.slice(1)
    await expect(
      createOnlineMultiplayerExecution({ session: fake.session, rules: other, signal: signal() }),
    ).rejects.toBeInstanceOf(BridgeProtocolError)
    expect(fake.left).toBe(0)
  })

  test('o contexto vem do estado da sala, e o estado vai à ponte (o anterior ao vínculo, coalescido)', async () => {
    const fake = fakeSession(snapshot({ tick: 0, slot: 2 }))
    const execution = await createOnlineMultiplayerExecution({
      session: fake.session,
      rules: race,
      signal: signal(),
    })
    expect(execution.context).toMatchObject({ playerSlot: 2, seatEpoch: 1, rulesHash })
    const first = execution.initial.publicState.tick
    fake.push(snapshot({ tick: 1, slot: 2 }))
    const host = recordingHost()
    execution.attach(host)
    expect(host.ticks()).toEqual([first + 1])
    fake.push(snapshot({ tick: 2, slot: 2 }))
    expect(host.ticks()).toEqual([first + 1, first + 2])
    await execution.close('replaced')
  })

  test('um estado de outra rodada ou de outra ocupação revoga a execução sem sair da sala', async () => {
    const fake = fakeSession(snapshot())
    const execution = await createOnlineMultiplayerExecution({
      session: fake.session,
      rules: race,
      signal: signal(),
    })
    execution.attach(recordingHost())
    fake.push({ ...snapshot({ tick: 1 }), simulationId: 'a0000000-0000-4000-8000-000000000099' })
    expect(await execution.closed).toBe('replaced')
    expect(fake.left).toBe(0)
  })

  test('o fim da sessão revoga com o motivo dela', async () => {
    for (const [reason, expected] of [
      ['access-ended', 'access-ended'],
      ['transport', 'transport'],
      ['ended', 'disposed'],
      ['replaced', 'replaced'],
      ['protocol', 'protocol'],
      ['failed', 'runtime-budget'],
      ['left', 'left'],
    ] as const) {
      const fake = fakeSession()
      const execution = await createOnlineMultiplayerExecution({
        session: fake.session,
        rules: race,
        signal: signal(),
      })
      fake.end(reason)
      expect(await execution.closed).toBe(expected)
    }
  })

  test('controle e ação passam pelo codec; a ação não repassada é dita à ponte', async () => {
    const fake = fakeSession()
    const execution = await createOnlineMultiplayerExecution({
      session: fake.session,
      rules: race,
      signal: signal(),
    })
    const move = { action: 'move', values: [1, 0] }
    const collect = { action: 'collect', values: [20, 0, 1, 0] }
    const live = new AbortController().signal
    execution.sink.sendInput(move, live)
    expect(await execution.sink.sendAction(collect, live)).toBe(true)
    fake.refuseForwarding()
    expect(await execution.sink.sendAction(collect, live)).toBe(false)
    // Ação confirmável não vai pelo canal do movimento; ação fora das regras não vai por nenhum.
    expect(() => execution.sink.sendInput(collect, live)).toThrow(BridgeProtocolError)
    expect(() => execution.sink.sendInput({ action: 'inexistente', values: [] }, live)).toThrow(
      BridgeProtocolError,
    )
    expect(fake.inputs).toEqual([move])
    expect(fake.actions).toHaveLength(2)
    await execution.close('replaced')
    expect(() => execution.sink.sendInput(move, live)).toThrow(BridgeProtocolError)
  })

  test('recomeçar a apresentação não sai da sala; sair da partida sai', async () => {
    const fake = fakeSession()
    const first = await createOnlineMultiplayerExecution({
      session: fake.session,
      rules: race,
      signal: signal(),
    })
    await first.close('replaced')
    expect(fake.left).toBe(0)
    const second = await createOnlineMultiplayerExecution({
      session: fake.session,
      rules: race,
      signal: signal(),
    })
    await second.sink.leave('left', new AbortController().signal)
    expect(await second.closed).toBe('left')
    expect(fake.left).toBe(1)
  })

  test('o sinal de quem hospeda revoga', async () => {
    const owner = new AbortController()
    const fake = fakeSession()
    const execution = await createOnlineMultiplayerExecution({
      session: fake.session,
      rules: race,
      signal: owner.signal,
    })
    owner.abort()
    expect(await execution.closed).toBe('disposed')
    expect(execution.signal.aborted).toBe(true)
  })
})
