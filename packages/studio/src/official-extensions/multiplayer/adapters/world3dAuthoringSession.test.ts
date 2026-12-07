/**
 * Mundo 3D com vínculo nativo (Etapa 3.4): a sessão comum dos motores 3D, a porta da variante
 * Multiplayer do runtime REAL, a ponte de réplicas da MP-38 com o mapa publicado e a sala local com o
 * kernel qualificado. O personagem a pé que a criança cria vira o jogador, com os pés na posição
 * do kernel; o recomeço leve da criança e a partida nova pela ponte não perdem o vínculo.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import type { Object3D } from 'three'
import type { World3dNativePresentation, World3dPersonToken } from '../../world-3d/runtimeContract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createLocalRoom } from '../simulator/controller'
import { simulatorControls } from '../simulator/rulesControls'
import { NETWORK_PRESETS } from '../simulator/types'
import { WORLD_3D_APPEARANCE, WORLD_3D_TOOLS } from './__fixtures__/world3d/appearance'
import { createKitWindow, photographWorld, settle } from './__fixtures__/world3d/kitWindow'
import { WORLD_3D_SOLO_SOURCE } from './__fixtures__/world3d/project'
import { compileWorld3dRules, WORLD_3D_REACTIONS } from './__fixtures__/world3d/rules'
import { createNativeAuthoringPresentation } from './nativeAuthoringPresentation'
import { game3dNativePose } from './nativeReplicaSession'
import { createWorld3dAdapter } from './world3d'
import { prepareWorld3dAuthoringSession, world3dNativeAnchor } from './world3dAuthoringSession'
import { WORLD_3D_PRESENTATION, world3dReplicaShapes } from './world3dPresentation'
import { createWorld3dRuntimeBridge } from './world3dRuntimeBridge'

const cleanup: (() => unknown)[] = []
afterEach(async () => {
  for (const work of cleanup.splice(0).reverse()) await work()
})

/** O mundo da fixture, com o valor do personagem guardado pela criança na janela. */
const SOURCE = WORLD_3D_SOLO_SOURCE.replace(
  'SZWorld3D.person("#f97316", "bone");',
  'window.__szPessoa = SZWorld3D.person("#f97316", "bone");',
)

describe('Mundo 3D · sessão', () => {
  test('regras de outra dimensão não abrem a sessão e a ponte que abria é liberada', async () => {
    let released = 0
    const errors: unknown[] = []
    const connection = Promise.resolve({
      dispose() {
        released++
      },
    })
    expect(() =>
      prepareWorld3dAuthoringSession({
        rules: { dimension: '2d' },
        declarationRules: {},
        context: {},
        initial: {},
        signal: new AbortController().signal,
        onError: (error) => errors.push(error),
        connection: connection as never,
        native: {} as never,
        engine: {} as never,
      }),
    ).toThrow('Confira as regras da partida.')
    await connection
    await new Promise((done) => setTimeout(done, 0))
    expect(released).toBe(1)
    expect(errors).toHaveLength(0)
  })

  test('a âncora do personagem é o fundo da forma, no centro dela', () => {
    expect(
      world3dNativeAnchor({
        definitionId: 'avatar',
        parts: [],
        center: [1, 2, 3],
        size: [1, 1.8, 1],
      }),
    ).toEqual([1, 1.1, 3])
  })
})

describe('Mundo 3D · vínculo nativo com a sala real', () => {
  test('o personagem a pé vira o jogador, com os pés na posição do kernel, e continua depois do recomeço', async () => {
    expect(SOURCE).not.toBe(WORLD_3D_SOLO_SOURCE)
    const kernel = await qualifiedKernel()
    const photo = await photographWorld()
    const { rules, map } = await compileWorld3dRules('cooperative', kernel.hash, photo)
    const holder: { port: World3dNativePresentation | null } = { port: null }
    const window = createKitWindow({
      source: SOURCE,
      multiplayerBootstrap: Object.freeze({
        registerWorld3D(presentation: World3dNativePresentation) {
          holder.port = presentation
        },
      }),
    })
    cleanup.push(() => window.api.disposeAll())
    const port = holder.port as World3dNativePresentation | null
    if (!port) throw new Error('A porta não foi entregue.')

    const room = await createLocalRoom({
      rules,
      kernel,
      seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
      simulationId: 'a0000000-0000-4000-8000-000000000344',
      network: NETWORK_PRESETS.ideal,
      networkSeed: 0x34,
    })
    cleanup.push(() => room.dispose())
    const slots: PlayerSlot[] = [1, 2, 3, 4]
    for (const slot of slots) await room.join(slot)
    await room.start()

    // Como na prévia: a ponte nasce antes do mundo (a porta chega antes do `start`).
    const { shapes } = world3dReplicaShapes(rules)
    const base = createWorld3dRuntimeBridge({
      api: window.api,
      events: window.events,
      rules,
      map,
      appearance: WORLD_3D_APPEARANCE,
      tools: WORLD_3D_TOOLS,
      reactions: WORLD_3D_REACTIONS,
      descriptor: WORLD_3D_PRESENTATION,
      controls: simulatorControls(rules),
      hud: window.hud,
    })
    const native = createNativeAuthoringPresentation<'world-3d', World3dPersonToken, never>({
      engineId: 'world-3d',
      base,
      native: port as never,
      rules: rules as never,
      ownSlot: 1,
      pose(view) {
        const shape = shapes[view.presentation.kind as number]
        if (!shape) throw new Error('forma ausente')
        return game3dNativePose(view, world3dNativeAnchor(shape)) as never
      },
      restartEndsNativeBindings: true,
    })
    cleanup.push(() => native.runtime.dispose())
    const stopFrame = port.present(native.prepareFrame, (error) => {
      throw error
    })
    cleanup.push(stopFrame)
    const adapter = createWorld3dAdapter(native.runtime)
    adapter.prepare({ rules, playerSlot: 1 })
    native.start()
    const confirm = async () => {
      // O dono do relógio manda a entrada do jogador 1 (o `flushInput` da sessão).
      for (const input of adapter.collectInput(room.stats().tick + 1))
        room.view(1).sendInput({ action: input.action, values: input.values })
      await room.step()
      const current = room.view(1).current()
      if (!current.confirmed) throw new Error('Sem estado confirmado.')
      adapter.applyParticipant(current.confirmed, current.effects)
      window.frame()
      window.frame()
      return current.confirmed
    }
    // O estado inicial chega antes do mundo: as réplicas esperam a primeira cena.
    await confirm()
    await window.run()
    await window.loaded()
    await settle()
    const person = window.global('__szPessoa') as World3dPersonToken
    expect(person).toBeTruthy()
    const scene = window.api.currentScene()!.scene
    const layer = scene.getObjectByName('sz-apresentacao')
    const shown = () => layer?.children.filter((child) => child.visible).length ?? 0
    await confirm()
    // Antes do vínculo, a réplica sintética mostra o próprio jogador.
    const before = shown()
    expect(before).toBeGreaterThan(0)
    native.presentation.bindPlayer(person, 1)
    native.presentation.usePlayerControls(person)
    native.presentation.followPlayer(person)

    const personGroup = (): Object3D => {
      const found = scene.children.find(
        (node) =>
          node.type === 'Group' &&
          node.children.length >= 1 &&
          node.visible &&
          node.name !== 'sz-apresentacao',
      )
      if (!found) throw new Error('o personagem não está visível')
      return found
    }
    const expectFeet = (state: Awaited<ReturnType<typeof confirm>>) => {
      const entity = state.publicState.entities.find(
        (item) => item.playerBinding && item.ownerSlot === 1,
      )
      if (!entity) throw new Error('Sem o personagem do jogador 1.')
      const handle = native.runtime.findBoundEntity(entity.entityId)
      expect(handle?.localId ?? 0).toBeLessThan(0)
      const kind = rules.entities.findIndex((definition) => definition.id === entity.definitionId)
      const expected = game3dNativePose(
        {
          entityId: entity.entityId,
          ownerSlot: 1,
          position: entity.position,
          rotation: entity.rotation,
          presentation: { kind },
        },
        world3dNativeAnchor(shapes[kind]!),
      )
      expect(window.api.playerPos('x')).toBeCloseTo(expected.x, 6)
      expect(window.api.playerPos('y')).toBeCloseTo(expected.y, 6)
      expect(window.api.playerPos('z')).toBeCloseTo(expected.z, 6)
      // Os pés ficam 0,9 m abaixo do centro da cápsula de 1,8 m.
      expect(entity.position[1] - expected.y).toBeCloseTo(0.9, 3)
    }

    let state = await confirm()
    state = await confirm()
    expectFeet(state)
    expect(window.api.isLocalPlayerSuspended()).toBe(true)
    expect(personGroup().visible).toBe(true)
    // A réplica sintética do próprio jogador saiu da camada: o personagem da criança o mostra.
    expect(shown()).toBe(before - 1)

    // Andar pela partida: a tecla vira entrada do kernel, e o personagem segue a pose confirmada.
    const startX = window.api.playerPos('x')
    window.key('KeyD', 'keydown')
    for (let index = 0; index < 12; index++) state = await confirm()
    window.key('KeyD', 'keyup')
    expectFeet(state)
    expect(window.api.playerPos('x')).toBeGreaterThan(startX + 0.05)

    // O recomeço leve da criança não roda o projeto de novo nem solta o personagem.
    window.api.restart()
    await settle()
    state = await confirm()
    state = await confirm()
    expectFeet(state)

    // A partida nova pela ponte refaz as réplicas; o vínculo volta pela reconciliação.
    native.runtime.restart()
    state = await confirm()
    state = await confirm()
    expectFeet(state)
    expect(shown()).toBe(before - 1)
  }, 60_000)
})
