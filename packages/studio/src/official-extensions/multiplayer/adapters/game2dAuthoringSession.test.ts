import { expect, test } from 'bun:test'
import type { ConfirmedSnapshot, KernelInput } from '@sistemazero/core/multiplayer'
import {
  type BridgeContext,
  type BridgeIntent,
  createHostBridge,
  createSandboxBridge,
} from '@sistemazero/multiplayer-client/bridge'
import { readQualifiedKernel } from '../../../../../../scripts/multiplayer/qualified-kernel'
import { createRecipientSnapshot } from '../../../../../multiplayer-sim/src/recipient'
import { createSimulation } from '../../../../../multiplayer-sim/src/session'
import { compileFamilyRules } from '../../../../tests/multiplayer/fixtures'
import { createGame2dWindow, observeRuntime } from '../../../../tests/multiplayer/game2dWindow'
import { simulatorControls } from '../simulator/rulesControls'
import { GAME_2D_PRESENTATION } from './game2d'
import {
  type Game2dAuthoringSessionOptions,
  prepareGame2dAuthoringSession,
} from './game2dAuthoringSession'

async function setup() {
  const kernel = await readQualifiedKernel()
  const compiled = await compileFamilyRules('cooperative', kernel.hash)
  const context: BridgeContext = {
    nonce: '0123456789abcdef0123456789abcdef',
    simulationId: crypto.randomUUID(),
    processGeneration: 1,
    playerSlot: 1,
    seatEpoch: 1,
    rulesHash: compiled.manifest.rulesHash,
    kernelHash: kernel.hash,
  }
  const simulation = await createSimulation({
    rules: compiled.rules,
    kernelHash: kernel.hash,
    kernelBytes: kernel.bytes,
    simulationId: context.simulationId,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    players: [1, 2, 3, 4],
    hostSlot: 1,
  })
  const initial = createRecipientSnapshot(simulation.step([], []), context)
  const window = createGame2dWindow("SZGame2D.setupStage(480,360,'#11172a');", true)
  if (!window.native) throw new Error('O motor real não entregou a apresentação nativa')
  const observation = observeRuntime(window.api)
  const ports = new MessageChannel()
  const inputs: BridgeIntent[] = []
  let notifyInput: (() => void) | null = null
  const host = await createHostBridge({
    port: ports.port1,
    rules: compiled.rules,
    context,
    sink: {
      sendInput(intent) {
        inputs.push(intent)
        notifyInput?.()
        notifyInput = null
      },
      async sendAction() {},
      async leave() {},
    },
  })
  const connection = await createSandboxBridge({
    port: ports.port2,
    rules: compiled.rules,
    context,
  })
  const errors: unknown[] = []
  const controller = new AbortController()
  const options: Game2dAuthoringSessionOptions = {
    connection: Promise.resolve(connection),
    rules: compiled.rules,
    declarationRules: compiled.declarationRules,
    context,
    initial,
    native: window.native,
    signal: controller.signal,
    onError: (error) => errors.push(error),
    engine: {
      api: observation.api,
      events: window.events,
      context: () => window.context,
      controls: simulatorControls(compiled.rules),
      descriptor: GAME_2D_PRESENTATION,
      appearance: compiled.rules.entities.map(() => ({ w: 16, h: 16, color: '#38bdf8' })),
    },
  }
  const owner = prepareGame2dAuthoringSession(options)
  await owner.ready
  const sprite = window.api.createSprite({ x: 0, y: 0, w: 50, h: 80, vx: 9 })
  const confirm = (snapshot: ConfirmedSnapshot) =>
    new Promise<void>((resolve, reject) => {
      const stop = connection.bridge.subscribeState(() => {
        stop()
        resolve()
      })
      if (!host.pushState(snapshot)) {
        stop()
        reject(new Error('Confirmação recusada'))
      }
    })
  let seq = 0
  return {
    kernel,
    compiled,
    context,
    simulation,
    initial,
    window,
    observation,
    inputs,
    owner,
    options,
    host,
    controlPlayer: owner.api.usePlayerControls,
    sprite,
    errors,
    nextInput: () =>
      new Promise<void>((resolve) => {
        notifyInput = resolve
      }),
    async step() {
      const pending: KernelInput[] = inputs.splice(0).map((intent) => ({
        ...intent,
        playerSlot: 1,
        seatEpoch: 1,
        seq: ++seq,
        tick: simulation.state.tick + 1,
      }))
      const snapshot = createRecipientSnapshot(simulation.step(pending, []), context)
      await confirm(snapshot)
      return snapshot
    },
    async close() {
      controller.abort()
      owner.dispose()
      await host.close()
      connection.dispose()
      simulation.dispose()
    },
  }
}

test('sprite real substitui apenas sua réplica e a entrada só move o que o kernel confirmou', async () => {
  const data = await setup()
  try {
    const before = data.observation.liveReplicas().length
    data.owner.api.bindPlayer(data.sprite, 1)
    expect(data.observation.liveReplicas()).toHaveLength(before - 1)
    expect(data.sprite.w).toBe(16)
    expect(data.sprite.h).toBe(16)
    data.controlPlayer(data.sprite)
    data.owner.start()
    const original = data.sprite.x
    data.sprite.x = 999
    data.window.api.applyVelocity(data.sprite)
    expect(data.sprite.x).toBe(original)
    const received = data.nextInput()
    data.window.key('ArrowRight', 'keydown')
    data.owner.flushInput(data.simulation.state.tick + 1)
    await received
    expect(data.sprite.x).toBe(original)
    const snapshot = await data.step()
    const entity = snapshot.publicState.entities.find(
      (entity) => entity.ownerSlot === 1 && entity.playerBinding,
    )
    if (!entity) throw new Error('O kernel não confirmou o personagem')
    expect(data.sprite.x).toBe(240 + entity.position[0] * 12 - 8)
    expect(data.sprite.x).toBeGreaterThan(original)
    expect(data.observation.liveReplicas()).toHaveLength(before - 1)
    expect(data.errors).toEqual([])
  } finally {
    await data.close()
  }
})

test('câmera e controles recusam outro jogador, cópia e referência destruída', async () => {
  const data = await setup()
  try {
    const other = data.window.api.createSprite()
    data.owner.api.bindPlayer(other, 2)
    expect(() => data.controlPlayer(other)).toThrow()
    expect(() => data.owner.api.followPlayer(other)).toThrow()
    data.owner.api.bindPlayer(data.sprite, 1)
    const copy = { ...data.sprite }
    expect(() => data.controlPlayer(copy)).toThrow()
    data.controlPlayer(data.sprite)
    data.owner.api.followPlayer(data.sprite)
    data.owner.start()
    data.window.api.setCamera(19, 23)
    expect(data.window.api.cameraX()).not.toBe(19)
    data.window.key('ArrowRight', 'keydown')
    data.window.key('Enter', 'keydown')
    data.window.api.destroySprite(data.sprite)
    expect(data.window.api.cameraX()).toBe(19)
    expect(data.window.api.cameraY()).toBe(23)
    expect(() => data.owner.api.followPlayer(data.sprite)).toThrow()
    data.owner.flushInput(data.simulation.state.tick + 1)
    // Ordering barrier on the real port; no timing-based wait.
    await data.owner.api.requestAction('fire', [])
    expect(
      data.inputs.every(
        (intent) => intent.action === 'move' && intent.values.every((value) => value === 0),
      ),
    ).toBe(true)
    expect(data.observation.destroyed(other)).toBe(false)
  } finally {
    await data.close()
  }
})

test('reiniciar e encerrar não destroem os personagens locais nem aceitam seus controles antigos', async () => {
  const data = await setup()
  try {
    data.owner.api.bindPlayer(data.sprite, 1)
    data.controlPlayer(data.sprite)
    data.owner.start()
    data.owner.restart()
    expect(() => data.owner.api.followPlayer(data.sprite)).toThrow()
    expect(() => data.owner.api.bindPlayer(data.sprite, 1)).toThrow()
    expect(data.observation.destroyed(data.sprite)).toBe(false)
    const replacement = data.window.api.createSprite()
    data.owner.api.bindPlayer(replacement, 1)
    data.controlPlayer(replacement)
    data.owner.dispose()
    expect(() => data.controlPlayer(replacement)).toThrow()
    expect(data.observation.destroyed(replacement)).toBe(false)
  } finally {
    await data.close()
  }
})

test('uma preparação recusada encerra também a porta que estava abrindo', async () => {
  const data = await setup()
  try {
    expect(() => prepareGame2dAuthoringSession({ ...data.options, rules: {} })).toThrow()
    expect(await data.host.closed).toBe('disposed')
    expect(() => data.owner.api.myPlayer()).toThrow()
  } finally {
    await data.close()
  }
})
