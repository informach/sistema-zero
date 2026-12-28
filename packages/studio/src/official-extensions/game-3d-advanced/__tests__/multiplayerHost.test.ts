/**
 * Porta nativa privada do Jogo 3D Avançado para o Multiplayer (Etapa 3.3, decisão de 06/12/2026: o
 * personagem que a criança cria vira o jogador). Runtime REAL (texto composto, `three` de verdade)
 * com um `WebGLRenderer` falso, a mesma bancada de `hostApi.test.ts`.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import * as RealThree from 'three'
import { compactOfficialRuntimeSource } from '../../runtimeSource'
import {
  GAME_KIT_3D_MULTIPLAYER_HOOKS,
  GAME_KIT_3D_MULTIPLAYER_VARIANTS,
  gameKit3DMultiplayerRuntimeFor,
  gameKit3DMultiplayerRuntimeForVariant,
  gameKit3DMultiplayerRuntimeWithoutSceneFor,
} from '../multiplayerRuntime'
import {
  GAME_KIT_3D_MULTIPLAYER_MARKERS,
  gameKit3DRuntime,
  gameKit3DRuntimeForVariant,
} from '../runtime'
import type { Game3dAdvancedHostApi, Game3dAdvancedNativePresentation } from '../runtimeContract'
import { GAME_KIT_3D_WITHOUT_SCENE_VARIANT } from '../sceneVariant'
import { type KitApi, loadStartedKit, makeFakeThree } from './kitHarness'

type Entity = { mesh: RealThree.Object3D; _alive: boolean }
type Api = KitApi &
  Game3dAdvancedHostApi & {
    recycleAll(mold: string): void
    disposeAll(): void
  }

const BOOTSTRAP = '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP'
const win = globalThis.window as unknown as Record<string, unknown>
const body = (variant = GAME_KIT_3D_MULTIPLAYER_VARIANTS[0]!) =>
  gameKit3DMultiplayerRuntimeForVariant(variant).replace(/^import \* as THREE from 'three';\n/, '')

let open: Api | null = null
const warnings: string[] = []
const originalWarn = console.warn
afterEach(() => {
  open?.disposeAll()
  open = null
  Reflect.deleteProperty(win, BOOTSTRAP)
  console.warn = originalWarn
  warnings.length = 0
})

function registrar() {
  const holder: { port: Game3dAdvancedNativePresentation | null } = { port: null }
  Object.defineProperty(win, BOOTSTRAP, {
    value: Object.freeze({
      registerGameKit3D(presentation: Game3dAdvancedNativePresentation) {
        holder.port = presentation
      },
    }),
    configurable: true,
  })
  return holder
}

function heroMold(api: KitApi, x = 0) {
  api.defineMold('heroi', { health: 3, speed: 4 }, () => {
    api.part({ shape: 'box', color: '#ff0000', w: 1, h: 2, d: 1, x, y: 1, z: 0 })
  })
}

async function start(recipe: (api: KitApi) => void = (api) => heroMold(api)) {
  const holder = registrar()
  console.warn = (...parts: unknown[]) => {
    warnings.push(parts.map(String).join(' '))
  }
  const kit = await loadStartedKit((api) => api.runProject(() => recipe(api)), { body: body() })
  const api = kit.api as Api
  open = api
  api.setState('jogando')
  const port = holder.port
  if (!port) throw new Error('A porta não foi entregue.')
  return { ...kit, api, port }
}

function spawnHero(api: Api, x = 0, y = 0, z = 0): Entity {
  const hero = api.spawn('heroi', x, y, z) as Entity | null
  if (!hero) throw new Error('O personagem não nasceu.')
  return hero
}

const pose = (x: number, y: number, z: number, q: readonly number[] = [0, 0, 0, 1]) => ({
  x,
  y,
  z,
  qx: q[0]!,
  qy: q[1]!,
  qz: q[2]!,
  qw: q[3]!,
})
const settle = async (rounds = 6) => {
  for (let index = 0; index < rounds; index++) await new Promise((done) => setTimeout(done, 0))
}

describe('Jogo 3D Avançado · bytes do motor individual', () => {
  test('o individual não tem marcador nem gancho; a variante é o individual mais os onze ganchos', () => {
    for (const variant of GAME_KIT_3D_MULTIPLAYER_VARIANTS) {
      const individual = gameKit3DRuntimeForVariant(variant)
      expect(individual.includes('__SZ_GAME_KIT_3D_MULTIPLAYER_')).toBe(false)
      expect(individual.includes('_multiplayer')).toBe(false)
      expect(individual.includes('registerGameKit3D')).toBe(false)
      let multiplayer = gameKit3DMultiplayerRuntimeForVariant(variant)
      for (const hook of Object.values(GAME_KIT_3D_MULTIPLAYER_HOOKS)) {
        const compacted = `${compactOfficialRuntimeSource(hook, { trimIndent: true })}\n`
        expect(multiplayer.split(compacted)).toHaveLength(2)
        multiplayer = multiplayer.replace(compacted, '')
      }
      expect(multiplayer).toBe(individual)
    }
    for (const variant of ['', `${GAME_KIT_3D_WITHOUT_SCENE_VARIANT}+investigar`, 'investigar'])
      expect(gameKit3DRuntimeForVariant(variant).includes('__SZ_GAME_KIT_3D_MULTIPLAYER_')).toBe(
        false,
      )
    expect(gameKit3DRuntime.includes('_multiplayer')).toBe(false)
    expect(Object.keys(GAME_KIT_3D_MULTIPLAYER_MARKERS).sort()).toEqual(
      Object.keys(GAME_KIT_3D_MULTIPLAYER_HOOKS).sort(),
    )
  })

  test('a prévia Multiplayer reconhece as variantes com e sem o cenário do Molda, sem Investigar (MP-37)', () => {
    expect(
      gameKit3DMultiplayerRuntimeFor(gameKit3DRuntimeForVariant(GAME_KIT_3D_WITHOUT_SCENE_VARIANT)),
    ).toBe(gameKit3DMultiplayerRuntimeForVariant(GAME_KIT_3D_WITHOUT_SCENE_VARIANT))
    // O runtime completo (com o cenário) é o da criança que usa `loadScene`.
    expect(gameKit3DMultiplayerRuntimeFor(gameKit3DRuntime)).toBe(
      gameKit3DMultiplayerRuntimeForVariant(''),
    )
    // O Pro ainda não leva o módulo das cenas: a troca dele só aceita a variante sem o cenário.
    expect(
      gameKit3DMultiplayerRuntimeWithoutSceneFor(
        gameKit3DRuntimeForVariant(GAME_KIT_3D_WITHOUT_SCENE_VARIANT),
      ),
    ).toBe(gameKit3DMultiplayerRuntimeForVariant(GAME_KIT_3D_WITHOUT_SCENE_VARIANT))
    expect(gameKit3DMultiplayerRuntimeWithoutSceneFor(gameKit3DRuntime)).toBeNull()
    expect(gameKit3DMultiplayerRuntimeFor(gameKit3DRuntimeForVariant('investigar'))).toBeNull()
    expect(
      gameKit3DMultiplayerRuntimeFor(
        gameKit3DRuntimeForVariant(`${GAME_KIT_3D_WITHOUT_SCENE_VARIANT}+investigar`),
      ),
    ).toBeNull()
    expect(gameKit3DMultiplayerRuntimeFor('outro motor')).toBeNull()
  })

  test('sem o registrador oficial, a variante roda como o jogo individual, sem porta', async () => {
    const kit = await loadStartedKit((api) => api.runProject(() => heroMold(api)), {
      body: body(),
    })
    const api = kit.api as Api
    open = api
    api.setState('jogando')
    expect(api.spawn('heroi', 0, 0, 0)).not.toBeNull()
    kit.step(2)
  })
})

describe('Jogo 3D Avançado · vínculo nativo', () => {
  test('a pose confirmada vence as escritas da criança, os comportamentos e a física, com um aviso só', async () => {
    const { api, port, step } = await start()
    const hero = spawnHero(api, 1, 0, 1)
    const binding = port.bind(hero)
    // O centro da caixa do molde (0, 1, 0) vai ao centro confirmado.
    binding.apply(pose(4, 5, 6))
    expect(hero.mesh.position.toArray()).toEqual([4, 4, 6])
    api.place(hero, -9, -9, -9)
    api.setVelocity(hero, 5, 0, 5)
    api.setYaw(hero, 45)
    hero.mesh.position.x = 100
    step(5)
    expect(hero.mesh.position.toArray()).toEqual([4, 4, 6])
    expect(hero.mesh.quaternion.toArray()).toEqual([0, 0, 0, 1])
    expect(api.posOf(hero, 'x')).toBe(4)
    expect(warnings.filter((text) => text.includes('compartilhado'))).toHaveLength(1)
    // A matriz do desenho usa a pose confirmada.
    hero.mesh.updateMatrixWorld(true)
    expect(new RealThree.Vector3().setFromMatrixPosition(hero.mesh.matrixWorld).toArray()).toEqual([
      4, 4, 6,
    ])
    // Solto, o personagem volta a aceitar o movimento local a partir da última pose.
    binding.release()
    api.setVelocity(hero, 0, 0, 0)
    api.place(hero, 7, 0, 9)
    expect(hero.mesh.position.toArray()).toEqual([7, 0, 9])
  })

  test('o giro confirmado leva o centro da caixa junto, e o giro em graus sai do mesmo quaternion', async () => {
    const { api, port } = await start((kitApi) => heroMold(kitApi, 1))
    const hero = spawnHero(api)
    const half = Math.SQRT1_2
    // Um quarto de volta em y: o centro (1, 1, 0) do molde vira (0, 1, -1) a partir dos pés.
    port.bind(hero).apply(pose(4, 5, 6, [0, half, 0, half]))
    const [x, y, z] = hero.mesh.position.toArray()
    expect(x).toBeCloseTo(4, 12)
    expect(y).toBeCloseTo(4, 12)
    expect(z).toBeCloseTo(7, 12)
    expect(hero.mesh.quaternion.y).toBeCloseTo(half, 12)
    expect(hero.mesh.rotation.y).toBeCloseTo(Math.PI / 2, 12)
  })

  test('parado, o motor congela a matriz; a pose nova volta a valer no desenho', async () => {
    const { api, port, step } = await start()
    const hero = spawnHero(api)
    const binding = port.bind(hero)
    binding.apply(pose(0, 1, 0))
    step(3)
    binding.apply(pose(10, 1, -2))
    step(3)
    hero.mesh.updateMatrixWorld(true)
    expect(new RealThree.Vector3().setFromMatrixPosition(hero.mesh.matrixWorld).toArray()).toEqual([
      10, 0, -2,
    ])
  })

  test('só um personagem nascido no motor nesta execução, vivo e uma vez, pode ser ligado', async () => {
    const { api, port } = await start()
    expect(() => port.bind({})).toThrow('nasceu no motor')
    expect(() => port.bind(new RealThree.Group())).toThrow('nasceu no motor')
    const hero = spawnHero(api)
    expect(() => port.bind(hero.mesh)).toThrow('nasceu no motor')
    port.bind(hero)
    expect(() => port.bind(hero)).toThrow('já está ligado')
    // Um modelo trocado depois de nascer não é o do motor.
    const other = spawnHero(api, 2, 0, 0)
    other.mesh = new RealThree.Group()
    expect(() => port.bind(other)).toThrow('não pode ser ligada')
    // Uma peça que já virou acessor da criança também não.
    const third = spawnHero(api, 4, 0, 0)
    Object.defineProperty(third.mesh.position, 'x', { get: () => 0, configurable: true })
    expect(() => port.bind(third)).toThrow('não pode ser ligada')
    // Recolhido, não liga mais.
    const fourth = spawnHero(api, 6, 0, 0)
    api.recycle(fourth)
    expect(() => port.bind(fourth)).toThrow('nasceu no motor')
  })

  test('a criança não troca o modelo nem as peças do personagem ligado', async () => {
    const { api, port } = await start()
    const hero = spawnHero(api)
    port.bind(hero)
    expect(() => {
      hero.mesh = new RealThree.Group()
    }).toThrow()
    expect(() =>
      Object.defineProperty(hero.mesh, 'position', { value: new RealThree.Vector3() }),
    ).toThrow()
    expect(() => Object.defineProperty(hero.mesh.position, 'x', { value: 1 })).toThrow()
  })

  test('recolher o personagem retira o vínculo, esconde e avisa quem ligou', async () => {
    const { api, port } = await start()
    const hero = spawnHero(api)
    let closed = 0
    const binding = port.bind(hero, () => closed++)
    api.recycle(hero)
    expect(closed).toBe(1)
    expect(hero.mesh.visible).toBe(false)
    expect(() => binding.apply(pose(0, 0, 0))).toThrow('vínculo válido')
  })

  test('"Recolher todos" também retira o vínculo', async () => {
    const { api, port } = await start()
    const hero = spawnHero(api)
    let closed = 0
    port.bind(hero, () => closed++)
    api.recycleAll('heroi')
    expect(closed).toBe(1)
  })

  test('o modelo reaproveitado do pool liga na vida nova, e a vida velha não', async () => {
    const { api, port } = await start()
    const first = spawnHero(api)
    port.bind(first).apply(pose(3, 1, 3))
    api.recycle(first)
    const second = spawnHero(api, -2, 0, -2)
    expect(second.mesh).toBe(first.mesh)
    // Solto, o modelo do pool aceitou a posição do nascimento novo.
    expect(second.mesh.position.toArray()).toEqual([-2, 0, -2])
    expect(second.mesh.visible).toBe(true)
    expect(() => port.bind(first)).toThrow('nasceu no motor')
    port.bind(second).apply(pose(5, 1, 5))
    expect(second.mesh.position.toArray()).toEqual([5, 0, 5])
  })

  test('a partida nova encerra os vínculos, e os personagens antigos não religam', async () => {
    const made: Entity[] = []
    const { api, port } = await start((kitApi) => {
      heroMold(kitApi)
      kitApi.onEnterState('jogando', () => {
        made.push(kitApi.spawn('heroi', 0, 0, 0) as Entity)
      })
    })
    expect(made).toHaveLength(1)
    let closed = 0
    const binding = port.bind(made[0]!, () => closed++)
    expect(api.restart()).toBe(true)
    await settle()
    expect(closed).toBe(1)
    expect(() => binding.apply(pose(0, 0, 0))).toThrow('vínculo válido')
    expect(() => port.bind(made[0]!)).toThrow('nasceu no motor')
    expect(made).toHaveLength(2)
    port.bind(made[1]!).apply(pose(1, 2, 1))
    expect(made[1]!.mesh.position.toArray()).toEqual([1, 1, 1])
  })

  test('a câmera de quem hospeda acompanha o personagem ligado e solta ao encerrar', async () => {
    const { api, port, step, renderers } = await start()
    const hero = spawnHero(api)
    const binding = port.bind(hero)
    binding.apply(pose(10, 1, -4))
    step(1)
    const camera = renderers[0]?.camera
    if (!camera) throw new Error('Sem câmera.')
    const before = camera.position.clone()
    const stop = port.follow(binding)
    step(1)
    expect(camera.position.x).toBeCloseTo(10, 6)
    expect(camera.position.z).toBeCloseTo(3, 6)
    stop()
    expect(camera.position.toArray()).toEqual(before.toArray())
    binding.release()
    expect(() => port.follow(binding)).toThrow('vínculo válido')
  })

  test('na partida nova, a criança liga e acompanha o personagem em "quando entrar em jogando"', async () => {
    const made: Entity[] = []
    const holder: { port: Game3dAdvancedNativePresentation | null } = { port: null }
    const { api, port, step, renderers } = await start((kitApi) => {
      heroMold(kitApi)
      kitApi.onEnterState('jogando', () => {
        const hero = kitApi.spawn('heroi', 0, 0, 0) as Entity
        made.push(hero)
        const port = holder.port
        if (!port) return
        const binding = port.bind(hero)
        binding.apply(pose(6, 1, -6))
        port.follow(binding)
      })
    })
    expect(made).toHaveLength(1)
    // A primeira partida começou antes de a porta chegar ao teste; a partida nova já a usa.
    holder.port = port
    expect(api.restart()).toBe(true)
    await settle()
    step(2)
    const camera = renderers[0]?.camera
    if (!camera) throw new Error('Sem câmera.')
    expect(made).toHaveLength(2)
    expect(made[1]!.mesh.position.toArray()).toEqual([6, 0, -6])
    expect(camera.position.x).toBeCloseTo(6, 6)
    expect(camera.position.z).toBeCloseTo(1, 6)
  })

  test('a ponte que muda o alvo da câmera fica com ela; ao soltar, a câmera volta ao personagem', async () => {
    const { api, port, step, renderers } = await start()
    port.present(
      () => {},
      () => {},
    )
    const hero = spawnHero(api)
    const binding = port.bind(hero)
    binding.apply(pose(10, 1, -4))
    port.follow(binding)
    step(1)
    const camera = renderers[0]?.camera
    const scene = api.currentScene()
    if (!camera || !scene) throw new Error('Sem câmera.')
    const layer = api.createPresentationLayer(scene)
    const box = layer?.createBox()
    if (!layer || !box) throw new Error('Sem camada.')
    layer.setPose(box, -20, 0, 20, 0, 0, 0, 1)
    // A réplica acompanhada pela ponte vale pela conferência da camada, não pelo vínculo.
    expect(api.hostFollowCamera(scene, box, { distance: 7, height: 4 })).toBe(true)
    step(1)
    expect(camera.position.x).toBeCloseTo(-20, 6)
    expect(api.releaseHostCamera(scene)).toBe(true)
    step(2)
    expect(camera.position.x).toBeCloseTo(10, 6)
    expect(camera.position.z).toBeCloseTo(3, 6)
  })

  test('a receita nova com o mundo pronto troca a cena, e a câmera volta a acompanhar o personagem', async () => {
    const { api, port, step, renderers } = await start()
    port.present(
      () => {},
      () => {},
    )
    const hero = spawnHero(api)
    const binding = port.bind(hero)
    binding.apply(pose(10, 1, -4))
    port.follow(binding)
    step(1)
    const before = api.currentScene()
    api.runProject(() => heroMold(api))
    expect(api.currentScene()).not.toBe(before)
    step(2)
    const camera = renderers[0]?.camera
    if (!camera) throw new Error('Sem câmera.')
    expect(camera.position.x).toBeCloseTo(10, 6)
    expect(camera.position.z).toBeCloseTo(3, 6)
  })

  test('a retirada de uma vida anterior não mostra o personagem que a criança escondeu', async () => {
    const { api, port } = await start()
    const first = spawnHero(api)
    port.bind(first)
    api.recycle(first)
    const second = spawnHero(api)
    expect(second.mesh).toBe(first.mesh)
    second.mesh.visible = false
    port.bind(second)
    expect(second.mesh.visible).toBe(false)
  })

  test('recolher o personagem acompanhado devolve a câmera da criança', async () => {
    const { api, port, step, renderers } = await start()
    const hero = spawnHero(api)
    const binding = port.bind(hero)
    binding.apply(pose(10, 1, -4))
    step(1)
    const camera = renderers[0]?.camera
    if (!camera) throw new Error('Sem câmera.')
    const before = camera.position.clone()
    port.follow(binding)
    step(1)
    api.recycle(hero)
    step(1)
    expect(camera.position.x).toBeCloseTo(before.x, 6)
    expect(camera.position.y).toBeCloseTo(before.y, 6)
    expect(camera.position.z).toBeCloseTo(before.z, 6)
  })

  test('a fase da apresentação roda em cada quadro, antes dos blocos da criança', async () => {
    const order: string[] = []
    const { port, step } = await start((kitApi) => {
      heroMold(kitApi)
      kitApi.onUpdate(() => order.push('criança'))
    })
    const stop = port.present(
      () => order.push('partida'),
      () => {},
    )
    step(2)
    expect(order).toEqual(['partida', 'criança', 'partida', 'criança'])
    stop()
    step(1)
    expect(order.at(-1)).toBe('criança')
    // Um erro da fase encerra só a apresentação, e quem preparou fica sabendo.
    const errors: unknown[] = []
    port.present(
      () => {
        throw new Error('fase quebrada')
      },
      (error) => errors.push(error),
    )
    step(2)
    expect(errors).toHaveLength(1)
  })

  test('o descarte da porta solta tudo e recusa vínculos novos', async () => {
    const { api, port } = await start()
    const hero = spawnHero(api)
    const binding = port.bind(hero)
    port.dispose()
    expect(() => binding.apply(pose(0, 0, 0))).toThrow()
    api.place(hero, 3, 3, 3)
    expect(hero.mesh.position.toArray()).toEqual([3, 3, 3])
    expect(() => port.bind(hero)).toThrow('não aceita mais')
  })

  test('o descarte geral do motor solta os vínculos', async () => {
    const { api, port } = await start()
    const hero = spawnHero(api)
    let closed = 0
    const binding = port.bind(hero, () => closed++)
    api.disposeAll()
    open = null
    expect(closed).toBe(1)
    expect(() => binding.apply(pose(0, 0, 0))).toThrow('vínculo válido')
  })
})

describe('Jogo 3D Avançado · cena que não pode ser criada', () => {
  function NoWebGL(): never {
    throw new Error('Error creating WebGL context.')
  }

  async function boot(registered: boolean) {
    const holder = registered ? registrar() : { port: null }
    console.warn = (...parts: unknown[]) => {
      warnings.push(parts.map(String).join(' '))
    }
    const { THREE } = makeFakeThree()
    new Function('THREE', 'window', body())({ ...THREE, WebGLRenderer: NoWebGL }, win)
    const api = win.SZGameKit3D as Api
    open = api
    return { api, port: holder.port as Game3dAdvancedNativePresentation | null }
  }

  test('sem WebGL, o motor avisa a partida e segue com o aviso de sempre ao projeto', async () => {
    const { api, port } = await boot(true)
    if (!port) throw new Error('A porta não foi entregue.')
    const errors: Error[] = []
    port.present(
      () => {},
      (error) => errors.push(error as Error),
    )
    api.runProject(() => heroMold(api))
    api.start()
    expect(errors).toHaveLength(1)
    expect(errors[0]?.name).toBe('MultiplayerSceneUnavailable')
    expect(errors[0]?.message).toContain('WebGL está desligado ou indisponível')
    expect(warnings.some((text) => text.includes('não consegui montar o mundo 3D'))).toBe(true)
  })

  test('o jogo individual continua só com o aviso de sempre', async () => {
    const { api, port } = await boot(false)
    expect(port).toBeNull()
    api.runProject(() => heroMold(api))
    api.start()
    expect(warnings.some((text) => text.includes('não consegui montar o mundo 3D'))).toBe(true)
  })
})
