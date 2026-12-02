import { expect, spyOn, test } from 'bun:test'
import * as prediction from '@sistemazero/multiplayer-client/prediction'
import fixture from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { parseRunnerArguments, runAdapterRunner } from '../../scripts/test-multiplayer-adapters'
import {
  decodeParticipantState,
  encodeParticipantState,
} from '../../src/official-extensions/multiplayer/adapter-runtime-contract'
import {
  createGame2dAdapter,
  GAME_2D_PRESENTATION,
} from '../../src/official-extensions/multiplayer/adapters/game2d'
import { createGame2dRuntimeBridge } from '../../src/official-extensions/multiplayer/adapters/game2dRuntimeBridge'
import { createLocalRoom } from '../../src/official-extensions/multiplayer/simulator/controller'
import { simulatorControls } from '../../src/official-extensions/multiplayer/simulator/rulesControls'
import { bunEnvironment, verifyAdapter } from './adapter-harness'
import { CheckLedger } from './contract'
import { createGame2dWindow, FAMILY_GAME_SCRIPT, observeRuntime } from './game2dWindow'
import {
  bridgeForEngine,
  inspectCycleSample,
  openLiveMatch,
  runAdapterVerification,
} from './harness-core'

test('uma falha de descarte só na segunda reprodução também reprova a evidência', async () => {
  let created = 0
  const result = await runAdapterVerification({
    engineId: 'game-2d',
    mode: 'cooperative',
    target: 'browser',
    scenarios: ['partida'],
    environment: await bunEnvironment(),
    adapter: {
      name: 'fixture:second-replay-leak',
      create(bridge) {
        if (++created <= 4) return createGame2dAdapter(bridgeForEngine(bridge, 'game-2d'))
        return createGame2dAdapter({
          ...bridgeForEngine(bridge, 'game-2d'),
          subscribeInput(listener) {
            bridge.subscribeInput(listener)
            return () => {}
          },
        })
      },
    },
  })
  expect(created).toBe(8)
  expect(result.passed).toBe(false)
  expect(result.checks.some((check) => check.name === 'dispose' && !check.passed)).toBe(true)
}, 60_000)

test('a demora para compilar a previsão não muda o replay da reconexão', async () => {
  const environment = await bunEnvironment()
  const request = {
    engineId: 'game-2d',
    mode: 'cooperative',
    target: 'browser',
    scenarios: ['reconexao'],
    environment,
    adapter: { name: 'official', create: createGame2dAdapter },
  } as const
  const normal = await runAdapterVerification(request)
  const create = prediction.createPredictionSession
  let calls = 0
  const delayed = spyOn(prediction, 'createPredictionSession').mockImplementation(
    async (options) => {
      if (++calls === 5) await new Promise((done) => setTimeout(done, 80))
      return create(options)
    },
  )
  try {
    const slow = await runAdapterVerification(request)
    expect(calls).toBeGreaterThanOrEqual(5)
    expect(normal.passed).toBe(true)
    expect(slow.passed).toBe(true)
    expect(slow.stateHashes).toEqual(normal.stateHashes)
  } finally {
    delayed.mockRestore()
  }
}, 60_000)

test('encerrar uma partida ao vivo espera o avanço pendente antes de descartar a sala', async () => {
  const match = await openLiveMatch({
    engineId: 'game-2d',
    mode: 'cooperative',
    target: 'browser',
    environment: await bunEnvironment(),
    adapter: { name: 'official', create: createGame2dAdapter },
  })
  const advanced = match.advance().then(
    () => null,
    (error: unknown) => error,
  )
  try {
    const closing = match.close()
    expect(await advanced).toBeNull()
    expect((await closing).some((check) => !check.passed)).toBe(false)
    await expect(match.advance()).rejects.toThrow()
  } finally {
    await match.close()
  }
}, 60_000)

test('o estado público e o privado precisam pertencer ao mesmo tick e época da vaga', async () => {
  const env = await bunEnvironment()
  const room = await createLocalRoom({ kernel: env.kernel, rules: env.rules.cooperative })
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const state = room.view(1).current().confirmed!
    expect(() => decodeParticipantState(encodeParticipantState(state))).not.toThrow()
    for (const patch of [
      { tick: state.privateState.tick + 1 },
      { revision: state.privateState.revision + 1 },
      { seatEpoch: state.privateState.seatEpoch + 1 },
    ]) {
      expect(() =>
        decodeParticipantState(
          encodeParticipantState({ ...state, privateState: { ...state.privateState, ...patch } }),
        ),
      ).toThrow()
    }
  } finally {
    await room.dispose()
  }
}, 60_000)

test('o runner recusa nomes herdados do protótipo', () => {
  expect(() => parseRunnerArguments(['--engine=toString', '--all-modes'])).toThrow()
})
test('o runner conserva o caminho de saída inteiro', () => {
  expect(
    parseRunnerArguments(['--engine=game-2d', '--all-modes', '--out=relatorio=a.json']).out,
  ).toBe('relatorio=a.json')
})

test('o runner não aprova uma execução sem modos', async () => {
  const result = await runAdapterRunner({
    engine: 'game-2d',
    modes: [],
    target: 'browser',
    out: null,
  })
  expect(result.passed).toBe(false)
})

function setup() {
  const window = createGame2dWindow(FAMILY_GAME_SCRIPT)
  const observed = observeRuntime(window.api)
  const baseline = window.listenerCount()
  const host = createGame2dRuntimeBridge({
    api: observed.api,
    events: window.events,
    context: () => window.context,
    appearance: [],
    descriptor: GAME_2D_PRESENTATION,
    controls: simulatorControls(fixture),
  })
  const adapter = createGame2dAdapter(host)
  return { window, observed, baseline, host, adapter }
}

test.each([
  { scenarios: [] },
  { scenarios: ['inexistente'] },
  { scenarios: ['coleta', 'inexistente'] },
])('seleção inválida %j não recebe aprovação', async ({ scenarios }) => {
  const result = await verifyAdapter('game-2d', 'cooperative', 'browser', { scenarios })
  expect(result.passed).toBe(false)
  expect(result.checks.some((check) => !check.passed && check.name === 'checks-complete')).toBe(
    true,
  )
}, 60_000)

test('um toque de movimento entre ticks produz um pulso e depois a parada', async () => {
  const s = setup()
  try {
    await s.adapter.attach({ playerSlot: 1, rules: fixture })
    s.window.key('ArrowRight', 'keydown')
    s.window.key('ArrowRight', 'keyup')
    expect(s.adapter.collectInput(2).map((input) => input.values)).toEqual([[1, 0]])
    expect(s.adapter.collectInput(3).map((input) => input.values)).toEqual([[0, 0]])
    expect(s.adapter.collectInput(4).map((input) => input.values)).toEqual([[0, 0]])
  } finally {
    s.adapter.detach()
    s.host.dispose()
  }
})

test('pausar antes do próximo tick cancela o pulso de movimento pendente', async () => {
  const s = setup()
  try {
    await s.adapter.attach({ playerSlot: 1, rules: fixture })
    s.window.key('ArrowRight', 'keydown')
    s.host.stop()
    s.host.resume()
    expect(s.adapter.collectInput(2).map((input) => input.values)).toEqual([[0, 0]])
  } finally {
    s.adapter.detach()
    s.host.dispose()
  }
})

test('uma amostra sem réplicas reprova os próprios checks do harness', () => {
  const ledger = new CheckLedger()
  inspectCycleSample(
    {
      cycle: 1,
      kind: 'recomeço',
      kernelInstances: 5,
      entities: 8,
      replicas: [0, 0, 0, 0],
      listenerDelta: [5, 5, 5, 5],
      memory: null,
    },
    { entities: 8, listenerDelta: [5, 5, 5, 5] },
    ledger,
  )
  expect(ledger.list().some((check) => !check.passed)).toBe(true)
})

test('falha da segunda assinatura desfaz a primeira e permite nova tentativa', async () => {
  const s = setup()
  let subscribed = 0
  let fail = true
  const adapter = createGame2dAdapter({
    ...s.host,
    subscribeInput(listener) {
      const stop = s.host.subscribeInput(listener)
      subscribed++
      return () => {
        subscribed--
        stop()
      }
    },
    subscribeLifecycle(listener) {
      if (fail) throw new Error('falha ao assinar lifecycle')
      return s.host.subscribeLifecycle(listener)
    },
  })
  try {
    await expect(adapter.attach({ playerSlot: 1, rules: fixture })).rejects.toThrow('lifecycle')
    expect(subscribed).toBe(0)
    fail = false
    await adapter.attach({ playerSlot: 1, rules: fixture })
    expect(subscribed).toBe(1)
  } finally {
    adapter.detach()
    s.host.dispose()
  }
})

test('um observador defeituoso não interrompe o descarte do motor', () => {
  const s = setup()
  const log = spyOn(console, 'error').mockImplementation(() => {})
  s.host.subscribeLifecycle(() => {
    throw new Error('observador defeituoso')
  })
  try {
    expect(() => s.host.dispose()).not.toThrow()
    expect(s.window.listenerCount()).toBe(s.baseline)
    expect(s.observed.liveSprites()).toHaveLength(0)
    expect(log).toHaveBeenCalled()
    expect(() => s.host.dispose()).not.toThrow()
  } finally {
    log.mockRestore()
  }
})

test('uma falha de attach reprova o cenário e libera todas as janelas preparadas', async () => {
  const base = await bunEnvironment()
  const windows = new Set<ReturnType<typeof base.createWindow>>()
  let rejected: unknown
  const evidence = await runAdapterVerification({
    engineId: 'game-2d',
    mode: 'cooperative',
    target: 'browser',
    scenarios: ['coleta'],
    environment: {
      ...base,
      createWindow(slot) {
        const window = base.createWindow(slot)
        windows.add(window)
        return window
      },
      releaseWindow(window) {
        windows.delete(window)
      },
    },
    adapter: {
      name: 'fixture:attach-failure',
      create(bridge) {
        const adapter = createGame2dAdapter(bridgeForEngine(bridge, 'game-2d'))
        return {
          ...adapter,
          async attach(context) {
            await adapter.attach(context)
            throw new Error('falha de attach')
          },
        }
      },
    },
  }).catch((error: unknown) => {
    rejected = error
    return null
  })
  expect(rejected).toBeUndefined()
  expect(evidence?.passed).toBe(false)
  expect(evidence?.checks.some((check) => !check.passed && check.name === 'adapter-errors')).toBe(
    true,
  )
  expect(windows.size).toBe(0)
}, 60_000)
