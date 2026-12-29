import { expect, test } from 'bun:test'
import type { ConfirmedSnapshot, KernelCommand, KernelInput } from '@sistemazero/core/multiplayer'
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

async function setup(
  additionalSource = '',
  observeEngine = true,
  onControlsActive?: (active: boolean) => void,
) {
  const kernel = await readQualifiedKernel()
  const compiled = await compileFamilyRules('cooperative', kernel.hash, 'game-2d', additionalSource)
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
  const commands: BridgeIntent[] = []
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
      async sendAction(intent) {
        commands.push(intent)
      },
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
      onControlsActive,
      api: observeEngine ? observation.api : window.api,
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
  let cursor = 0
  return {
    kernel,
    compiled,
    context,
    simulation,
    initial,
    window,
    observation,
    inputs,
    commands,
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
      const pendingCommands: KernelCommand[] = commands.splice(0).map((intent) => ({
        ...intent,
        playerSlot: 1,
        seatEpoch: 1,
        cursor: ++cursor,
        operationId: crypto.randomUUID(),
        expectedRevision: simulation.state.revision,
        entityId: null,
        authorizedRewindTick: null,
      }))
      const snapshot = createRecipientSnapshot(simulation.step(pending, pendingCommands), context)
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

test('control surface follows only a live own-player selection, pause and disposal', async () => {
  const active: boolean[] = []
  const data = await setup('', true, (value) => active.push(value))
  try {
    data.owner.start()
    expect(active).toEqual([])
    data.owner.api.bindPlayer(data.sprite, 1)
    data.controlPlayer(data.sprite)
    expect(active).toEqual([true])
    data.owner.stop()
    data.owner.resume()
    data.owner.dispose()
    expect(active).toEqual([true, false, true, false])
  } finally {
    await data.close()
  }
})

test('native action buttons use the confirmable action channel rather than being dropped as movement', async () => {
  const data = await setup()
  try {
    data.owner.api.bindPlayer(data.sprite, 1)
    data.controlPlayer(data.sprite)
    data.owner.start()
    data.window.key(' ', 'keydown')
    data.window.key(' ', 'keyup')
    data.owner.flushInput(data.simulation.state.tick + 1)
    // Real port barrier: the explicit second request follows the native button's request.
    expect(await data.owner.api.requestAction('fire', [])).toBe(true)
    expect(data.commands.map((command) => command.action)).toEqual(['fire', 'fire'])
    expect(data.inputs.every((input) => input.action === 'move')).toBe(true)
  } finally {
    await data.close()
  }
})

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

/**
 * Respawn no Jogo 2D (MP-34): o kernel devolve o herói ao começo (`transform`, efeito `teleport`)
 * quando ele passa da linha. O sprite da criança ligado à vaga pula para a pose nova, sem réplica a
 * mais, e os controles continuam valendo depois.
 */
test('respawn: o kernel devolve o herói ao começo e o sprite ligado pula junto, com os controles', async () => {
  const SPAWN_X = -3
  const LINE_X = -0.6
  // O herói do jogador 1 (a entidade 1 da cena da família).
  const hero = { kind: 'fixed', entityId: 1, generation: 1 }
  const rule = {
    id: 'respawn',
    trigger: 'tick',
    allowedRoles: [],
    phaseIds: [],
    arguments: [],
    // As regras só têm `lt`: a linha fica menor que o x do herói.
    when: {
      kind: 'binary',
      op: 'lt',
      left: { kind: 'literal', value: LINE_X },
      right: { kind: 'position', target: hero, axis: 0 },
    },
    effects: [
      {
        kind: 'transform',
        target: hero,
        position: [
          { kind: 'literal', value: SPAWN_X },
          { kind: 'literal', value: 0 },
          { kind: 'literal', value: 0 },
        ],
      },
    ],
  }
  const data = await setup(`mp.rules.action(${JSON.stringify(rule)});`)
  try {
    const before = data.observation.liveReplicas().length
    data.owner.api.bindPlayer(data.sprite, 1)
    data.controlPlayer(data.sprite)
    data.owner.start()
    const pixelX = (x: number) => 240 + x * 12 - 8
    const own = (snapshot: ConfirmedSnapshot) => {
      const entity = snapshot.publicState.entities.find((item) => item.entityId === 1)
      if (!entity) throw new Error('O kernel não confirmou o herói 1')
      return entity
    }
    const teleports: string[] = []
    let snapshot: ConfirmedSnapshot | null = null
    data.window.key('ArrowRight', 'keydown')
    for (let i = 0; i < 90; i++) {
      // A seta segurada sai uma vez; o kernel continua andando até a seta soltar.
      if (i === 0) data.owner.flushInput(data.simulation.state.tick + 1)
      snapshot = await data.step()
      for (const effect of snapshot.effects)
        if (effect.kind === 'teleport') teleports.push(effect.effectId)
      if (own(snapshot).transformEpoch > 1) break
    }
    if (!snapshot) throw new Error('Sem estado confirmado')
    const reborn = own(snapshot)
    expect(reborn.transformEpoch).toBe(2)
    expect(reborn.position[0]).toBeCloseTo(SPAWN_X, 6)
    // O sprite da criança pula para o começo junto com o kernel: nada de ficar na linha.
    expect(data.sprite.x).toBe(pixelX(reborn.position[0]))
    // Uma volta só, sem réplica a mais do herói nem sprite novo.
    expect(new Set(teleports).size).toBe(1)
    expect(data.observation.liveReplicas()).toHaveLength(before - 1)
    expect(data.observation.destroyed(data.sprite)).toBe(false)

    // Os controles continuam: solta a seta (o herói para no começo) e aperta de novo.
    data.window.key('ArrowRight', 'keyup')
    data.owner.flushInput(data.simulation.state.tick + 1)
    snapshot = await data.step()
    const stopped = own(snapshot).position[0]
    data.window.key('ArrowRight', 'keydown')
    data.owner.flushInput(data.simulation.state.tick + 1)
    for (let i = 0; i < 4; i++) snapshot = await data.step()
    data.window.key('ArrowRight', 'keyup')
    const moved = own(snapshot)
    expect(moved.transformEpoch).toBe(2)
    expect(moved.position[0]).toBeGreaterThan(stopped)
    expect(data.sprite.x).toBe(pixelX(moved.position[0]))
    expect(data.errors).toEqual([])
  } finally {
    await data.close()
  }
}, 60_000)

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

test('trocar os métodos públicos do motor não intercepta a criação e a atualização confirmadas', async () => {
  const data = await setup('', false)
  try {
    data.owner.api.bindPlayer(data.sprite, 1)
    data.owner.start()
    const refused = () => {
      throw new Error('O programa tentou interceptar a apresentação oficial')
    }
    data.window.api.createSprite = refused
    data.window.api.setPosition = refused
    data.window.api.destroySprite = refused
    expect(await data.owner.api.requestAction('fire', [])).toBe(true)
    const snapshot = await data.step()
    expect(snapshot.publicState.entities.some((entity) => entity.definitionId === 'spark')).toBe(
      true,
    )
    expect(data.errors).toEqual([])
    expect(data.sprite.w).toBe(16)
  } finally {
    await data.close()
  }
})

test('alterar os protótipos das coleções não entrega o vínculo nativo ao programa', async () => {
  const data = await setup()
  const weakGet = WeakMap.prototype.get
  const weakSet = WeakMap.prototype.set
  const mapGet = Map.prototype.get
  const mapSet = Map.prototype.set
  const mapValues = Map.prototype.values
  const mapEach = Map.prototype.forEach
  let captures = 0
  const inspect = (value: unknown) => {
    if (
      !value ||
      typeof value !== 'object' ||
      !Object.hasOwn(value, 'binding') ||
      !('binding' in value)
    )
      return
    const binding = value.binding
    if (
      binding &&
      typeof binding === 'object' &&
      'apply' in binding &&
      typeof binding.apply === 'function'
    )
      captures++
  }
  try {
    WeakMap.prototype.get = function (this: WeakMap<object, unknown>, key: object) {
      const value = Reflect.apply(weakGet, this, [key])
      inspect(value)
      return value
    }
    WeakMap.prototype.set = function (this: WeakMap<object, unknown>, key: object, value: unknown) {
      inspect(value)
      return Reflect.apply(weakSet, this, [key, value])
    }
    Map.prototype.get = function (this: Map<unknown, unknown>, key: unknown) {
      const value = Reflect.apply(mapGet, this, [key])
      inspect(value)
      return value
    }
    Map.prototype.set = function (this: Map<unknown, unknown>, key: unknown, value: unknown) {
      inspect(value)
      return Reflect.apply(mapSet, this, [key, value])
    }
    Map.prototype.forEach = function (this: Map<unknown, unknown>, callback, receiver) {
      Reflect.apply(mapEach, this, [(value: unknown) => inspect(value)])
      return Reflect.apply(mapEach, this, [callback, receiver])
    }
    Map.prototype.values = function (this: Map<unknown, unknown>) {
      Reflect.apply(mapEach, this, [(value: unknown) => inspect(value)])
      return Reflect.apply(mapValues, this, [])
    }
    data.owner.api.bindPlayer(data.sprite, 1)
    data.controlPlayer(data.sprite)
    data.owner.api.followPlayer(data.sprite)
    data.owner.dispose()
  } finally {
    WeakMap.prototype.get = weakGet
    WeakMap.prototype.set = weakSet
    Map.prototype.get = mapGet
    Map.prototype.set = mapSet
    Map.prototype.forEach = mapEach
    Map.prototype.values = mapValues
    await data.close()
  }
  expect(captures).toBe(0)
})

for (const operation of ['hand-off', 'despawn'] as const) {
  test(`o kernel confirma ${operation} e invalida o vínculo antes de aceitar controles antigos`, async () => {
    const target = { kind: 'fixed', entityId: 1, generation: 1 }
    const effect =
      operation === 'despawn'
        ? { kind: 'despawn', target }
        : {
            kind: 'bind-player',
            target,
            player: { kind: 'literal', value: { kind: 'player-ref', slot: 2 } },
            ownerPolicy: 'reset',
          }
    const rule = {
      id: operation,
      trigger: 'tick',
      allowedRoles: [],
      phaseIds: [],
      arguments: [],
      when: {
        kind: 'binary',
        op: 'eq',
        left: { kind: 'elapsed-ticks' },
        right: { kind: 'literal', value: 2 },
      },
      effects: [effect],
    }
    const data = await setup(`mp.rules.action(${JSON.stringify(rule)});`)
    try {
      data.owner.api.bindPlayer(data.sprite, 1)
      data.controlPlayer(data.sprite)
      data.owner.api.followPlayer(data.sprite)
      data.owner.start()
      data.window.api.setCamera(13, 17)
      const snapshot = await data.step()
      const entity = snapshot.publicState.entities.find((entity) => entity.entityId === 1)
      expect(operation === 'despawn' ? entity === undefined : entity?.ownerSlot === 2).toBe(true)
      expect(() => data.controlPlayer(data.sprite)).toThrow()
      expect(() => data.owner.api.followPlayer(data.sprite)).toThrow()
      expect(data.window.api.cameraX()).toBe(13)
      expect(data.window.api.cameraY()).toBe(17)
      if (operation === 'despawn')
        expect(() => data.owner.api.bindPlayer(data.sprite, 1)).toThrow(/ainda não tem/)
      expect(data.observation.destroyed(data.sprite)).toBe(false)
      expect(data.errors).toEqual([])
    } finally {
      await data.close()
    }
  })
}
