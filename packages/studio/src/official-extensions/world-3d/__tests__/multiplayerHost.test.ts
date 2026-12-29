/**
 * Porta nativa privada do Mundo 3D para o Multiplayer (Etapa 3.4, decisão de 06/12/2026: o
 * personagem que a criança cria vira o jogador). Runtime REAL (texto composto, `three` de verdade)
 * com um `WebGLRenderer` falso, a mesma bancada de `hostApi.test.ts`.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type * as RealThree from 'three'
import { compactOfficialRuntimeSource } from '../../runtimeSource'
import {
  WORLD_3D_MULTIPLAYER_HOOKS,
  WORLD_3D_MULTIPLAYER_VARIANTS,
  world3DMultiplayerRuntimeFor,
  world3DMultiplayerRuntimeForVariant,
  world3DMultiplayerRuntimeWithoutSceneFor,
} from '../multiplayerRuntime'
import { WORLD_3D_MULTIPLAYER_MARKERS, world3DRuntime, world3DRuntimeForVariant } from '../runtime'
import type {
  World3dHostApi,
  World3dNativePresentation,
  World3dPersonToken,
} from '../runtimeContract'
import { WORLD_3D_WITHOUT_SCENE_VARIANT } from '../sceneVariant'
import {
  type FakeRenderer,
  loadStartedWorld,
  makeFakeThree,
  pressKey,
  releaseKey,
  type WorldApi,
} from './kitHarness'

type Api = Omit<WorldApi, 'person'> &
  World3dHostApi & {
    person(color: string, hat: string): World3dPersonToken | undefined
    restart(): void
  }

const BOOTSTRAP = '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP'
const win = globalThis.window as unknown as Record<string, unknown>
const body = (variant = WORLD_3D_MULTIPLAYER_VARIANTS[0]!) =>
  world3DMultiplayerRuntimeForVariant(variant).replace(/^import \* as THREE from 'three';\n/, '')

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
  const holder: { port: World3dNativePresentation | null } = { port: null }
  Object.defineProperty(win, BOOTSTRAP, {
    value: Object.freeze({
      registerWorld3D(presentation: World3dNativePresentation) {
        holder.port = presentation
      },
    }),
    configurable: true,
  })
  return holder
}

/** O mundo da criança com o personagem a pé; `token` é o que `person` devolveu. */
async function start(recipe?: (api: Api) => void) {
  const holder = registrar()
  console.warn = (...parts: unknown[]) => {
    warnings.push(parts.map(String).join(' '))
  }
  let token: World3dPersonToken | undefined
  const world = await loadStartedWorld(
    (raw) => {
      const api = raw as Api
      token = api.person('#f97316', 'bone')
      recipe?.(api)
    },
    {},
    undefined,
    body(),
  )
  const api = world.api as Api
  open = api
  const port = holder.port
  if (!port) throw new Error('A porta não foi entregue.')
  if (!token) throw new Error('O personagem não devolveu o valor da execução.')
  return { ...world, api, port, token }
}

/** A cena 3D vigente (os objetos estão nela). */
function sceneOf(renderers: FakeRenderer[]): RealThree.Scene {
  const scene = renderers[0]?.scene
  if (!scene) throw new Error('sem cena desenhada')
  return scene
}

/** O grupo do personagem a pé: o único com pernas e braços do boneco. */
function personGroup(renderers: FakeRenderer[]): RealThree.Object3D {
  let found: RealThree.Object3D | null = null
  sceneOf(renderers).traverse((node) => {
    const parts = node.children.length
    if (!found && node.type === 'Group' && parts >= 5 && node.parent?.type === 'Scene') found = node
  })
  if (!found) throw new Error('o personagem não está na cena')
  return found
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
const yawQuaternion = (yaw: number) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] as const
const settle = async (rounds = 6) => {
  for (let index = 0; index < rounds; index++) await new Promise((done) => setTimeout(done, 0))
}

describe('Mundo 3D · bytes do motor individual', () => {
  test('o individual não tem marcador nem gancho; a variante é o individual mais os nove ganchos', () => {
    for (const variant of WORLD_3D_MULTIPLAYER_VARIANTS) {
      const individual = world3DRuntimeForVariant(variant)
      expect(individual.includes('__SZ_WORLD_3D_MULTIPLAYER_')).toBe(false)
      expect(individual.includes('_multiplayer')).toBe(false)
      expect(individual.includes('registerWorld3D')).toBe(false)
      let multiplayer = world3DMultiplayerRuntimeForVariant(variant)
      for (const hook of Object.values(WORLD_3D_MULTIPLAYER_HOOKS)) {
        const compacted = `${compactOfficialRuntimeSource(hook, { trimIndent: true })}\n`
        expect(multiplayer.split(compacted)).toHaveLength(2)
        multiplayer = multiplayer.replace(compacted, '')
      }
      expect(multiplayer).toBe(individual)
    }
    for (const variant of ['', `${WORLD_3D_WITHOUT_SCENE_VARIANT}+investigar`, 'investigar'])
      expect(world3DRuntimeForVariant(variant).includes('__SZ_WORLD_3D_MULTIPLAYER_')).toBe(false)
    expect(world3DRuntime.includes('_multiplayer')).toBe(false)
    expect(Object.keys(WORLD_3D_MULTIPLAYER_MARKERS).sort()).toEqual(
      Object.keys(WORLD_3D_MULTIPLAYER_HOOKS).sort(),
    )
  })

  test('a prévia Multiplayer reconhece as variantes com e sem o cenário do Molda, sem Investigar (MP-38)', () => {
    expect(
      world3DMultiplayerRuntimeFor(world3DRuntimeForVariant(WORLD_3D_WITHOUT_SCENE_VARIANT)),
    ).toBe(world3DMultiplayerRuntimeForVariant(WORLD_3D_WITHOUT_SCENE_VARIANT))
    // Desde a MP-38 o runtime completo (o da criança que usa o cenário) abre a partida.
    expect(world3DMultiplayerRuntimeFor(world3DRuntime)).toBe(
      world3DMultiplayerRuntimeForVariant(''),
    )
    // O Pro continua com a tabela de antes: só a variante sem o cenário (MP-44).
    expect(world3DMultiplayerRuntimeWithoutSceneFor(world3DRuntime)).toBeNull()
    expect(
      world3DMultiplayerRuntimeWithoutSceneFor(
        world3DRuntimeForVariant(WORLD_3D_WITHOUT_SCENE_VARIANT),
      ),
    ).toBe(world3DMultiplayerRuntimeForVariant(WORLD_3D_WITHOUT_SCENE_VARIANT))
    expect(
      world3DMultiplayerRuntimeFor(
        world3DRuntimeForVariant(`${WORLD_3D_WITHOUT_SCENE_VARIANT}+investigar`),
      ),
    ).toBeNull()
    expect(world3DMultiplayerRuntimeFor('outro motor')).toBeNull()
  })

  test('sem o registrador oficial, a variante roda como o jogo individual, sem porta', async () => {
    let token: unknown = 'não chamado'
    const world = await loadStartedWorld(
      (raw) => {
        token = (raw as Api).person('#f97316', 'bone')
      },
      {},
      undefined,
      body(),
    )
    open = world.api as Api
    expect(token).toBeUndefined()
    expect(Object.hasOwn(win, BOOTSTRAP)).toBe(false)
  })
})

describe('Mundo 3D · o personagem a pé vira o jogador', () => {
  test('a pose confirmada põe os pés e a frente; o teclado não move o personagem vinculado', async () => {
    const { api, port, token, renderers, step } = await start()
    const scene = api.currentScene()
    if (!scene) throw new Error('sem cena')
    // A partida compartilhada segura o jogador da criança (a ponte da MP-38 faz isso na cena).
    expect(api.suspendLocalPlayer(scene)).toBe(true)
    const group = personGroup(renderers)
    expect(group.visible).toBe(false)
    let frames = 0
    const binding = port.bind(token)
    port.present(
      () => {
        frames++
        binding.apply(pose(3, 1.5, -4, yawQuaternion(Math.PI / 2)))
      },
      (error) => {
        throw error
      },
    )
    pressKey('w', 'KeyW')
    step(10)
    releaseKey('w', 'KeyW')
    expect(frames).toBe(10)
    expect(group.visible).toBe(true)
    expect(group.position.x).toBeCloseTo(3, 6)
    expect(group.position.y).toBeCloseTo(1.5, 6)
    expect(group.position.z).toBeCloseTo(-4, 6)
    expect(group.rotation.y).toBeCloseTo(Math.PI / 2, 6)
    expect(api.playerPos('x')).toBeCloseTo(3, 6)
    expect(api.playerPos('z')).toBeCloseTo(-4, 6)
  })

  test('a mesma execução devolve o mesmo valor; o personagem anda e anima pela pose', async () => {
    const { api, port, token, renderers, step } = await start()
    expect(api.person('#f97316', 'bone')).toBe(token)
    const scene = api.currentScene()!
    api.suspendLocalPlayer(scene)
    const binding = port.bind(token)
    let x = 0
    port.present(
      () => {
        x += 0.15
        binding.apply(pose(x, 0, 0))
      },
      (error) => {
        throw error
      },
    )
    const group = personGroup(renderers)
    const legs = group.children.map((child) => child.rotation.x)
    step(20)
    // A perna balança com a velocidade da pose (a animação de sempre do boneco).
    expect(group.children.some((child, index) => child.rotation.x !== legs[index])).toBe(true)
    expect(group.position.x).toBeGreaterThan(2.5)
  })

  test('"Levar o personagem" da criança não vale com o vínculo, com um aviso só', async () => {
    const { api, port, token, step } = await start()
    api.suspendLocalPlayer(api.currentScene()!)
    const binding = port.bind(token)
    binding.apply(pose(5, 0, 5))
    api.personPlace(-20, -20, 0)
    api.personPlace(-30, -30, 0)
    step(2)
    expect(api.playerPos('x')).toBeCloseTo(5, 6)
    expect(warnings.filter((line) => line.includes('compartilhado'))).toHaveLength(1)
  })

  test('soltar devolve a suspensão: o personagem some e o aviso de encerramento sai', async () => {
    const { api, port, token, renderers, step } = await start()
    api.suspendLocalPlayer(api.currentScene()!)
    let closed = 0
    const binding = port.bind(token, () => {
      closed++
    })
    binding.apply(pose(1, 0, 1))
    step(2)
    const group = personGroup(renderers)
    expect(group.visible).toBe(true)
    binding.release()
    step(1)
    expect(group.visible).toBe(false)
    expect(closed).toBe(1)
    expect(() => binding.apply(pose(2, 0, 2))).toThrow('vínculo válido')
    // Um vínculo novo do mesmo personagem volta a valer.
    port.bind(token).apply(pose(2, 0, 2))
    expect(api.playerPos('x')).toBeCloseTo(2, 6)
  })

  test('recusa outro objeto, um segundo vínculo e o personagem de uma execução encerrada', async () => {
    const { port, token } = await start()
    expect(() => port.bind({} as World3dPersonToken)).toThrow('criado nesta execução')
    expect(() => port.bind(new Proxy({}, { get: () => token }) as World3dPersonToken)).toThrow(
      'criado nesta execução',
    )
    port.bind(token)
    expect(() => port.bind(token)).toThrow('já está ligado')
    port.reset()
    expect(() => port.bind(token)).toThrow('criado nesta execução')
  })

  test('recusa ligar o personagem que está dentro do veículo', async () => {
    const holder = registrar()
    let token: World3dPersonToken | undefined
    const world = await loadStartedWorld(
      (raw) => {
        const api = raw as Api
        api.car({ style: 'passeio', color: '#ef4444' })
        token = api.person('#f97316', 'bone')
      },
      {},
      undefined,
      body(),
    )
    open = world.api as Api
    const port = holder.port!
    // Entra no carrinho pelo E, como a criança faria (o carrinho nasce perto do personagem).
    const api = world.api as Api
    api.carPlace(api.playerPos('x'), api.playerPos('z'), 0)
    pressKey('e', 'KeyE')
    world.step(2)
    releaseKey('e', 'KeyE')
    world.step(1)
    expect(() => port.bind(token!)).toThrow('a pé')
  })

  test('a câmera do mundo acompanha o personagem vinculado', async () => {
    const { api, port, token, renderers, step } = await start()
    api.suspendLocalPlayer(api.currentScene()!)
    const binding = port.bind(token)
    port.present(
      () => binding.apply(pose(30, 0, 30)),
      (error) => {
        throw error
      },
    )
    port.follow(binding)
    step(30)
    const camera = renderers[0]!.camera!
    expect(Math.hypot(camera.position.x - 30, camera.position.z - 30)).toBeLessThan(10)
  })

  test('ligar e acompanhar antes do "start" (a ordem de sempre do projeto) valem quando o mundo existe', async () => {
    const holder = registrar()
    let follow: (() => void) | null = null
    let binding: ReturnType<World3dNativePresentation['bind']> | null = null
    const world = await loadStartedWorld(
      (raw) => {
        const api = raw as Api
        const token = api.person('#f97316', 'bone')!
        const port = holder.port!
        // Antes do mundo: sem câmera e sem cena, nada é recusado.
        binding = port.bind(token)
        binding.apply(pose(-25, 0, 20))
        follow = port.follow(binding)
        port.present(
          () => binding?.apply(pose(-25, 0, 20)),
          (error) => {
            throw error
          },
        )
      },
      {},
      undefined,
      body(),
    )
    open = world.api as Api
    expect(follow).toBeTypeOf('function')
    world.step(30)
    expect(open.playerPos('x')).toBeCloseTo(-25, 6)
    const camera = world.renderers[0]!.camera!
    expect(Math.hypot(camera.position.x + 25, camera.position.z - 20)).toBeLessThan(10)
  })

  test('o descarte geral solta o vínculo e avisa', async () => {
    const { api, port, token } = await start()
    let closed = 0
    port.bind(token, () => {
      closed++
    })
    api.disposeAll()
    open = null
    expect(closed).toBe(1)
    expect(() => port.bind(token)).toThrow()
  })

  test('sem WebGL, o motor avisa a partida pela fase de apresentação', async () => {
    const holder = registrar()
    console.warn = () => {}
    const { THREE } = makeFakeThree({
      WebGLRenderer: function NoGl() {
        throw new Error('Error creating WebGL context.')
      },
    })
    new Function('THREE', 'window', body())(THREE, win)
    const api = win.SZWorld3D as Api
    open = api
    const port = holder.port!
    const errors: unknown[] = []
    port.present(
      () => {},
      (error) => errors.push(error),
    )
    api.setup({ style: 'floresta', world: 120 })
    api.start()
    await settle()
    expect(errors).toHaveLength(1)
    expect((errors[0] as Error).name).toBe('MultiplayerSceneUnavailable')
  })
})
