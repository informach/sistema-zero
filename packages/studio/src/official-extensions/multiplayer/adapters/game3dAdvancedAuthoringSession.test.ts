/**
 * Jogo 3D Avançado com vínculo nativo (Etapa 3.3): a sessão comum dos motores 3D, a porta da
 * variante Multiplayer do runtime REAL, a ponte de réplicas da MP-37 e a sala local com o kernel
 * qualificado. O personagem que a criança faz nascer em "quando o jogo entrar no estado jogando"
 * vira o jogador, e continua sendo depois da partida nova.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import type { Object3D } from 'three'
import { type KitApi, loadStartedKit } from '../../game-3d-advanced/__tests__/kitHarness'
import {
  GAME_KIT_3D_MULTIPLAYER_VARIANTS,
  gameKit3DMultiplayerRuntimeForVariant,
} from '../../game-3d-advanced/multiplayerRuntime'
import type {
  Game3dAdvancedHostApi,
  Game3dAdvancedNativePresentation,
} from '../../game-3d-advanced/runtimeContract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createLocalRoom } from '../simulator/controller'
import { simulatorControls } from '../simulator/rulesControls'
import { NETWORK_PRESETS } from '../simulator/types'
import { GAME_3D_ADVANCED_APPEARANCE } from './__fixtures__/game3dAdvanced/appearance'
import { compileGame3dAdvancedRules } from './__fixtures__/game3dAdvanced/rules'
import { createGame3dAdvancedAdapter } from './game3dAdvanced'
import { prepareGame3dAdvancedAuthoringSession } from './game3dAdvancedAuthoringSession'
import { GAME_3D_ADVANCED_PRESENTATION } from './game3dAdvancedPresentation'
import { createGame3dAdvancedRuntimeBridge } from './game3dAdvancedRuntimeBridge'
import { game3dReplicaShapes } from './game3dPresentation'
import { createNativeAuthoringPresentation } from './nativeAuthoringPresentation'
import { game3dNativePose } from './nativeReplicaSession'

type Entity = { mesh: Object3D; _alive: boolean }
type Api = KitApi & Game3dAdvancedHostApi & { disposeAll(): void }

const BOOTSTRAP = '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP'
const win = globalThis.window as unknown as Record<string, unknown>
const cleanup: (() => unknown)[] = []
afterEach(async () => {
  for (const work of cleanup.splice(0).reverse()) await work()
  Reflect.deleteProperty(win, BOOTSTRAP)
})

describe('Jogo 3D Avançado · sessão', () => {
  test('regras de outra dimensão não abrem a sessão e a ponte que abria é liberada', async () => {
    let released = 0
    const errors: unknown[] = []
    const connection = Promise.resolve({
      dispose() {
        released++
      },
    })
    expect(() =>
      prepareGame3dAdvancedAuthoringSession({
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
})

describe('Jogo 3D Avançado · vínculo nativo com a sala real', () => {
  test('o personagem nascido em "jogando" vira o jogador, e o da partida nova também', async () => {
    const kernel = await qualifiedKernel()
    const { rules } = await compileGame3dAdvancedRules('cooperative', kernel.hash)
    const holder: { port: Game3dAdvancedNativePresentation | null } = { port: null }
    Object.defineProperty(win, BOOTSTRAP, {
      value: Object.freeze({
        registerGameKit3D(presentation: Game3dAdvancedNativePresentation) {
          holder.port = presentation
        },
      }),
      configurable: true,
    })
    const heroes: Entity[] = []
    let bindHero: ((hero: Entity) => void) | null = null
    const kit = await loadStartedKit(
      (api) =>
        api.runProject(() => {
          api.defineMold('heroi', { health: 3, speed: 4 }, () => {
            api.part({ shape: 'box', color: '#fbbf24', w: 1, h: 2, d: 1, x: 0, y: 1, z: 0 })
          })
          api.onEnterState('jogando', () => {
            const hero = api.spawn('heroi', 0, 0, 0) as Entity
            heroes.push(hero)
            bindHero?.(hero)
          })
        }),
      {
        body: gameKit3DMultiplayerRuntimeForVariant(GAME_KIT_3D_MULTIPLAYER_VARIANTS[0]!).replace(
          /^import \* as THREE from 'three';\n/,
          '',
        ),
      },
    )
    const api = kit.api as Api
    cleanup.push(() => api.disposeAll())
    const port = holder.port
    if (!port) throw new Error('A porta não foi entregue.')

    const room = await createLocalRoom({
      rules,
      kernel,
      seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
      simulationId: 'a0000000-0000-4000-8000-000000000333',
      network: NETWORK_PRESETS.ideal,
      networkSeed: 0x33,
    })
    cleanup.push(() => room.dispose())
    const slots: PlayerSlot[] = [1, 2, 3, 4]
    for (const slot of slots) await room.join(slot)
    await room.start()

    const shapes = game3dReplicaShapes(rules)
    const listeners = new Map<string, ((event: unknown) => void)[]>()
    const base = createGame3dAdvancedRuntimeBridge({
      api,
      events: {
        addEventListener: (type, listener) =>
          listeners.set(type, [...(listeners.get(type) ?? []), listener as never]),
        removeEventListener: () => {},
      },
      rules,
      appearance: GAME_3D_ADVANCED_APPEARANCE,
      descriptor: GAME_3D_ADVANCED_PRESENTATION,
      controls: simulatorControls(rules),
      hud: () => {},
    })
    const native = createNativeAuthoringPresentation<'game-3d-advanced', Entity, never>({
      engineId: 'game-3d-advanced',
      base,
      native: port as never,
      rules: rules as never,
      ownSlot: 1,
      pose(view) {
        const shape = shapes[view.presentation.kind as number]
        if (!shape) throw new Error('forma ausente')
        return game3dNativePose(view, shape.center) as never
      },
      restartEndsNativeBindings: true,
    })
    cleanup.push(() => native.runtime.dispose())
    const stopFrame = port.present(native.prepareFrame, (error) => {
      throw error
    })
    cleanup.push(stopFrame)
    const adapter = createGame3dAdvancedAdapter(native.runtime)
    adapter.prepare({ rules, playerSlot: 1 })
    native.start()
    const confirm = async () => {
      await room.step()
      const current = room.view(1).current()
      if (!current.confirmed) throw new Error('Sem estado confirmado.')
      adapter.applyParticipant(current.confirmed, current.effects)
      kit.step(2)
      return current.confirmed
    }
    await confirm()
    bindHero = (hero) => {
      native.presentation.bindPlayer(hero, 1)
      native.presentation.usePlayerControls(hero)
      native.presentation.followPlayer(hero)
    }

    const ownEntity = (state: Awaited<ReturnType<typeof confirm>>) => {
      const entity = state.publicState.entities.find(
        (item) => item.playerBinding && item.ownerSlot === 1,
      )
      if (!entity) throw new Error('Sem o personagem do jogador 1.')
      return entity
    }
    const expectAt = (hero: Entity, state: Awaited<ReturnType<typeof confirm>>) => {
      const entity = ownEntity(state)
      const handle = native.runtime.findBoundEntity(entity.entityId)
      expect(handle?.localId ?? 0).toBeLessThan(0)
      expect(hero.mesh.visible).toBe(true)
      const kind = rules.entities.findIndex((definition) => definition.id === entity.definitionId)
      const shape = shapes[kind]
      if (!shape) throw new Error('Sem a forma do personagem.')
      const expected = game3dNativePose(
        {
          entityId: entity.entityId,
          ownerSlot: 1,
          position: entity.position,
          rotation: entity.rotation,
          presentation: { kind },
        },
        shape.center,
      )
      // O centro da caixa do molde (0, 1, 0) fica no centro confirmado.
      expect(hero.mesh.position.x).toBeCloseTo(expected.x, 6)
      expect(hero.mesh.position.y).toBeCloseTo(expected.y - 1, 6)
      expect(hero.mesh.position.z).toBeCloseTo(expected.z, 6)
    }

    // Menu → jogando: a criança liga o personagem dentro do gancho, e o motor só avisa a partida
    // nova (`restart`) depois dele.
    api.setState('jogando')
    await new Promise((done) => setTimeout(done, 0))
    expect(heroes).toHaveLength(1)
    let state = await confirm()
    state = await confirm()
    expectAt(heroes[0]!, state)

    // "Jogar de novo": a partida nova solta o personagem velho, e a criança liga o novo.
    expect(api.restart()).toBe(true)
    await new Promise((done) => setTimeout(done, 0))
    expect(heroes).toHaveLength(2)
    state = await confirm()
    state = await confirm()
    expectAt(heroes[1]!, state)
    expect(() => port.bind(heroes[0]!)).toThrow('nasceu no motor')
  }, 30_000)
})

/**
 * `nextLevel` durante a partida (MP-37): a próxima fase é do jogo de cada tela. Ela tira do jogo os
 * personagens locais (como no jogo individual) e roda de novo "Quando começar uma fase", onde a
 * criança faz o herói nascer e o liga à vaga. A partida não recomeça: o kernel, as réplicas dos
 * outros jogadores e os efeitos já mostrados continuam, e o herói da fase nova volta a ser o jogador
 * na pose confirmada. O herói da fase anterior não controla mais nada.
 */
describe('Jogo 3D Avançado · próxima fase durante a partida', () => {
  test('a fase nova liga o herói novo à mesma vaga, sem recomeçar a partida', async () => {
    const kernel = await qualifiedKernel()
    const { rules } = await compileGame3dAdvancedRules('cooperative', kernel.hash)
    const holder: { port: Game3dAdvancedNativePresentation | null } = { port: null }
    Object.defineProperty(win, BOOTSTRAP, {
      value: Object.freeze({
        registerGameKit3D(presentation: Game3dAdvancedNativePresentation) {
          holder.port = presentation
        },
      }),
      configurable: true,
    })
    const heroes: Entity[] = []
    const levels: number[] = []
    let bindHero: ((hero: Entity) => void) | null = null
    const kit = await loadStartedKit(
      (api) =>
        api.runProject(() => {
          api.defineMold('heroi', { health: 3, speed: 4 }, () => {
            api.part({ shape: 'box', color: '#fbbf24', w: 1, h: 2, d: 1, x: 0, y: 1, z: 0 })
          })
          api.onLevelStart(() => {
            levels.push(api.level())
            const hero = api.spawn('heroi', 0, 0, 0) as Entity
            heroes.push(hero)
            bindHero?.(hero)
          })
        }),
      {
        body: gameKit3DMultiplayerRuntimeForVariant(GAME_KIT_3D_MULTIPLAYER_VARIANTS[0]!).replace(
          /^import \* as THREE from 'three';\n/,
          '',
        ),
      },
    )
    const api = kit.api as Api
    cleanup.push(() => api.disposeAll())
    const port = holder.port
    if (!port) throw new Error('A porta não foi entregue.')

    const room = await createLocalRoom({
      rules,
      kernel,
      seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
      simulationId: 'a0000000-0000-4000-8000-000000000337',
      network: NETWORK_PRESETS.ideal,
      networkSeed: 0x37,
    })
    cleanup.push(() => room.dispose())
    const slots: PlayerSlot[] = [1, 2, 3, 4]
    for (const slot of slots) await room.join(slot)
    await room.start()

    const shapes = game3dReplicaShapes(rules)
    const base = createGame3dAdvancedRuntimeBridge({
      api,
      events: { addEventListener: () => {}, removeEventListener: () => {} },
      rules,
      appearance: GAME_3D_ADVANCED_APPEARANCE,
      descriptor: GAME_3D_ADVANCED_PRESENTATION,
      controls: simulatorControls(rules),
      hud: () => {},
    })
    const lifecycle: string[] = []
    base.subscribeLifecycle((event) => lifecycle.push(event))
    const native = createNativeAuthoringPresentation<'game-3d-advanced', Entity, never>({
      engineId: 'game-3d-advanced',
      base,
      native: port as never,
      rules: rules as never,
      ownSlot: 1,
      pose(view) {
        const shape = shapes[view.presentation.kind as number]
        if (!shape) throw new Error('forma ausente')
        return game3dNativePose(view, shape.center) as never
      },
      restartEndsNativeBindings: true,
    })
    cleanup.push(() => native.runtime.dispose())
    const stopFrame = port.present(native.prepareFrame, (error) => {
      throw error
    })
    cleanup.push(stopFrame)
    const adapter = createGame3dAdvancedAdapter(native.runtime)
    adapter.prepare({ rules, playerSlot: 1 })
    native.start()
    const confirm = async () => {
      await room.step()
      const current = room.view(1).current()
      if (!current.confirmed) throw new Error('Sem estado confirmado.')
      adapter.applyParticipant(current.confirmed, current.effects)
      kit.step(2)
      return current.confirmed
    }
    await confirm()
    bindHero = (hero) => {
      native.presentation.bindPlayer(hero, 1)
      native.presentation.usePlayerControls(hero)
      native.presentation.followPlayer(hero)
    }
    const ownEntity = (state: Awaited<ReturnType<typeof confirm>>) => {
      const entity = state.publicState.entities.find(
        (item) => item.playerBinding && item.ownerSlot === 1,
      )
      if (!entity) throw new Error('Sem o personagem do jogador 1.')
      return entity
    }
    const expectBound = (hero: Entity, state: Awaited<ReturnType<typeof confirm>>) => {
      const entity = ownEntity(state)
      const handle = native.runtime.findBoundEntity(entity.entityId)
      expect(handle?.localId ?? 0).toBeLessThan(0)
      expect(hero.mesh.visible).toBe(true)
      const kind = rules.entities.findIndex((definition) => definition.id === entity.definitionId)
      const shape = shapes[kind]
      if (!shape) throw new Error('Sem a forma do personagem.')
      const expected = game3dNativePose(
        {
          entityId: entity.entityId,
          ownerSlot: 1,
          position: entity.position,
          rotation: entity.rotation,
          presentation: { kind },
        },
        shape.center,
      )
      expect(hero.mesh.position.x).toBeCloseTo(expected.x, 6)
      expect(hero.mesh.position.y).toBeCloseTo(expected.y - 1, 6)
      expect(hero.mesh.position.z).toBeCloseTo(expected.z, 6)
    }
    /** As outras vagas aparecem como réplicas, uma por entidade, na fase 1 e na fase 2. */
    const otherHeroes = (state: Awaited<ReturnType<typeof confirm>>) =>
      state.publicState.entities.filter((item) => item.playerBinding && item.ownerSlot !== 1)

    api.setState('jogando')
    await new Promise((done) => setTimeout(done, 0))
    let state = await confirm()
    state = await confirm()
    expect(levels).toEqual([1])
    expectBound(heroes[0]!, state)
    const before = lifecycle.length
    for (const other of otherHeroes(state))
      expect(native.runtime.findBoundEntity(other.entityId)?.localId ?? 0).toBeGreaterThan(0)
    const replicaHandles = otherHeroes(state).map(
      (other) => native.runtime.findBoundEntity(other.entityId)?.localId,
    )

    // A criança pede a próxima fase no meio da partida.
    api.nextLevel()
    state = await confirm()
    state = await confirm()
    expect(api.level()).toBe(2)
    expect(levels).toEqual([1, 2])
    expect(heroes).toHaveLength(2)
    // O herói da fase 2 é o jogador, na pose que o kernel confirmou.
    expectBound(heroes[1]!, state)
    // O da fase 1 saiu do jogo e não volta a ser ligado.
    expect(() => port.bind(heroes[0]!)).toThrow()
    // A partida não recomeçou: nenhum aviso de recomeço e as mesmas réplicas dos outros.
    expect(lifecycle.slice(before)).not.toContain('restart')
    expect(
      otherHeroes(state).map((other) => native.runtime.findBoundEntity(other.entityId)?.localId),
    ).toEqual(replicaHandles)
    expect(state.publicState.tick).toBeGreaterThan(0)
  }, 30_000)
})
