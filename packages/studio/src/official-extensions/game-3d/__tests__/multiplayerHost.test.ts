/**
 * Porta nativa privada do Jogo 3D para o Multiplayer (Etapa 3.2, decisão de 06/12/2026: o objeto
 * que a criança cria vira o jogador). Runtime REAL (texto composto, `three` de verdade) com um
 * `WebGLRenderer` falso, como `hostApi.test.ts`.
 */
import { describe, expect, test } from 'bun:test'
import * as RealThree from 'three'
import { compactOfficialRuntimeSource } from '../../runtimeSource'
import {
  GAME_3D_MULTIPLAYER_HOOKS,
  GAME_3D_MULTIPLAYER_VARIANTS,
  gameThreeDMultiplayerRuntimeFor,
  gameThreeDMultiplayerRuntimeForVariant,
} from '../multiplayerRuntime'
import {
  GAME_3D_MULTIPLAYER_MARKERS,
  gameThreeDRuntime,
  gameThreeDRuntimeForVariant,
} from '../runtime'
import type { Game3dNativePresentation } from '../runtimeContract'

class FakeRenderer {
  loop: ((time: number) => void) | null = null
  shadowMap = { enabled: false, type: 0 }
  setPixelRatio() {}
  setSize() {}
  setAnimationLoop(loop: ((time: number) => void) | null) {
    this.loop = loop
  }
  render() {}
  dispose() {}
  forceContextLoss() {}
}

interface World {
  readonly renderer: FakeRenderer
  readonly camera: RealThree.Camera
}
type Api = {
  createScene(id: string): World
  createBox(world: World, options?: { size?: number }): RealThree.Mesh | null
  createSphere(world: World, options?: { radius?: number }): RealThree.Mesh | null
  setPosition(object: RealThree.Object3D, x: number, y: number, z: number): void
  setRotation(object: RealThree.Object3D, x: number, y: number, z: number): void
  remove(world: World, object: RealThree.Object3D): void
  animate(world: World, callback: (dt: number) => void): void
  runProject(factory: () => void): void
  restart(): void
  currentScene(): World | null
  disposeAll(): void
}

const settle = async (rounds = 12) => {
  for (let index = 0; index < rounds; index++) await new Promise((done) => setTimeout(done, 0))
}

function boot(registered = true, Renderer: new () => unknown = FakeRenderer) {
  const warnings: string[] = []
  const document = globalThis.document.implementation.createHTMLDocument('Jogo 3D')
  document.body.innerHTML = '<canvas id="tela" width="480" height="270"></canvas>'
  const win: Record<string, unknown> = {
    document,
    devicePixelRatio: 1,
    innerWidth: 800,
    innerHeight: 600,
    addEventListener() {},
    removeEventListener() {},
  }
  let port: Game3dNativePresentation | null = null
  if (registered)
    Object.defineProperty(win, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP', {
      value: Object.freeze({
        registerGame3d(presentation: Game3dNativePresentation) {
          port = presentation
        },
      }),
      configurable: true,
    })
  const consoleObject = {
    log() {},
    info() {},
    debug() {},
    warn: (...parts: unknown[]) => warnings.push(parts.map(String).join(' ')),
    error: (...parts: unknown[]) => warnings.push(`erro: ${parts.map(String).join(' ')}`),
  }
  const body = gameThreeDMultiplayerRuntimeForVariant(GAME_3D_MULTIPLAYER_VARIANTS[0]!).replace(
    /^import \* as THREE from 'three';\s*/,
    '',
  )
  new Function('THREE', 'window', 'document', 'console', body)(
    { ...RealThree, WebGLRenderer: Renderer },
    win,
    document,
    consoleObject,
  )
  const api = win.SZGame3D as Api
  let time = 1000
  return {
    api,
    port: port as Game3dNativePresentation | null,
    warnings,
    frame() {
      time += 1000 / 60
      api.currentScene()?.renderer.loop?.(time)
    },
  }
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

function scene() {
  const engine = boot()
  if (!engine.port) throw new Error('A porta não foi entregue.')
  const world = engine.api.createScene('tela')
  engine.api.animate(world, () => {})
  const box = engine.api.createBox(world)
  if (!box) throw new Error('Objeto ausente.')
  return { ...engine, port: engine.port, world, box }
}

describe('Jogo 3D · bytes do motor individual', () => {
  test('o individual não tem marcador nem gancho; a variante é o individual mais os nove ganchos', () => {
    for (const variant of GAME_3D_MULTIPLAYER_VARIANTS) {
      const individual = gameThreeDRuntimeForVariant(variant)
      expect(individual.includes('__SZ_GAME_3D_MULTIPLAYER_')).toBe(false)
      expect(individual.includes('_multiplayer')).toBe(false)
      expect(individual.includes('registerGame3d')).toBe(false)
      let multiplayer = gameThreeDMultiplayerRuntimeForVariant(variant)
      for (const hook of Object.values(GAME_3D_MULTIPLAYER_HOOKS)) {
        const compacted = `${compactOfficialRuntimeSource(hook, { trimIndent: true })}\n`
        expect(multiplayer.split(compacted)).toHaveLength(2)
        multiplayer = multiplayer.replace(compacted, '')
      }
      expect(multiplayer).toBe(individual)
    }
    expect(gameThreeDRuntime.includes('__SZ_GAME_3D_MULTIPLAYER_')).toBe(false)
    expect(Object.keys(GAME_3D_MULTIPLAYER_MARKERS)).toEqual(Object.keys(GAME_3D_MULTIPLAYER_HOOKS))
  })

  test('a prévia Multiplayer reconhece as quatro variantes, com o cenário do Molda (MP-36)', () => {
    for (const variant of GAME_3D_MULTIPLAYER_VARIANTS)
      expect(gameThreeDMultiplayerRuntimeFor(gameThreeDRuntimeForVariant(variant))).toBe(
        gameThreeDMultiplayerRuntimeForVariant(variant),
      )
    // O runtime completo (com o cenário e o Kit Plataforma) é o da criança que usa `loadScene`.
    expect(gameThreeDMultiplayerRuntimeFor(gameThreeDRuntime)).toBe(
      gameThreeDMultiplayerRuntimeForVariant(''),
    )
    expect(gameThreeDMultiplayerRuntimeFor('outro motor')).toBeNull()
  })

  test('sem o registrador oficial, a variante roda como o jogo individual, sem porta', () => {
    const { api, port } = boot(false)
    expect(port).toBeNull()
    const world = api.createScene('tela')
    expect(api.createBox(world)).not.toBeNull()
    api.disposeAll()
  })
})

describe('Jogo 3D · vínculo nativo', () => {
  test('a pose confirmada vence as escritas da criança e a física, com um aviso só', () => {
    const { api, port, box, warnings } = scene()
    api.setPosition(box, 1, 2, 3)
    const binding = port.bind(box)
    const half = Math.SQRT1_2
    binding.apply(pose(4, 5, 6, [0, half, 0, half]))
    expect(box.position.toArray()).toEqual([4, 5, 6])
    expect(box.quaternion.y).toBeCloseTo(half, 12)
    expect(box.rotation.y).toBeCloseTo(Math.PI / 2, 12)
    api.setPosition(box, -9, -9, -9)
    box.position.x = 100
    box.quaternion.set(0, 0, 0, 1)
    api.setRotation(box, 0, 0, 0)
    expect(box.position.toArray()).toEqual([4, 5, 6])
    expect(box.quaternion.y).toBeCloseTo(half, 12)
    expect(box.rotation.y).toBeCloseTo(Math.PI / 2, 12)
    // A matriz do desenho usa a pose confirmada.
    box.updateMatrixWorld(true)
    expect(new RealThree.Vector3().setFromMatrixPosition(box.matrixWorld).toArray()).toEqual([
      4, 5, 6,
    ])
    expect(warnings.filter((text) => text.includes('compartilhado'))).toHaveLength(1)
    // Solto, o objeto volta a aceitar as escritas locais a partir da última pose.
    binding.release()
    api.setPosition(box, 7, 8, 9)
    expect(box.position.toArray()).toEqual([7, 8, 9])
    api.disposeAll()
  })

  test('só um objeto nascido no motor nesta execução, e uma vez, pode ser ligado', () => {
    const { api, port, box, world } = scene()
    expect(() => port.bind(new RealThree.Mesh())).toThrow('criado pelo motor')
    expect(() => port.bind({} as RealThree.Object3D)).toThrow('criado pelo motor')
    port.bind(box)
    expect(() => port.bind(box)).toThrow('já está ligado')
    // Uma peça trocada depois de nascer não é a do motor.
    const other = api.createSphere(world)
    if (!other) throw new Error('Objeto ausente.')
    Object.defineProperty(other, 'position', { value: new RealThree.Vector3() })
    expect(() => port.bind(other)).toThrow('não pode ser ligada')
    // Um campo que já virou acessor da criança também não.
    const third = api.createBox(world)
    if (!third) throw new Error('Objeto ausente.')
    Object.defineProperty(third.position, 'x', { get: () => 0, configurable: true })
    expect(() => port.bind(third)).toThrow('não pode ser ligada')
    api.disposeAll()
  })

  test('a criança não troca as peças do objeto ligado nem os campos presos', () => {
    const { api, port, box } = scene()
    port.bind(box)
    expect(() =>
      Object.defineProperty(box, 'position', { value: new RealThree.Vector3() }),
    ).toThrow()
    expect(() => Object.defineProperty(box.position, 'x', { value: 1 })).toThrow()
    api.disposeAll()
  })

  test('apagar o objeto retira o vínculo, esconde e avisa quem ligou', () => {
    const { api, port, box, world } = scene()
    let closed = 0
    const binding = port.bind(box, () => closed++)
    api.remove(world, box)
    expect(closed).toBe(1)
    expect(() => binding.apply(pose(0, 0, 0))).toThrow('vínculo válido')
    api.disposeAll()
  })

  test('retirar esconde; um novo vínculo mostra de novo', () => {
    const { api, port, box } = scene()
    port.bind(box).retire()
    expect(box.visible).toBe(false)
    port.bind(box)
    expect(box.visible).toBe(true)
    api.disposeAll()
  })

  test('o recomeço encerra os vínculos e os objetos antigos não religam', async () => {
    const engine = boot()
    const port = engine.port
    if (!port) throw new Error('A porta não foi entregue.')
    const made: RealThree.Mesh[] = []
    engine.api.runProject(() => {
      const world = engine.api.createScene('tela')
      const box = engine.api.createBox(world)
      if (box) made.push(box)
    })
    let closed = 0
    const binding = port.bind(made[0]!, () => closed++)
    engine.api.restart()
    await settle()
    expect(closed).toBe(1)
    expect(() => binding.apply(pose(0, 0, 0))).toThrow('vínculo válido')
    expect(() => port.bind(made[0]!)).toThrow('criado pelo motor')
    // O objeto da execução nova liga.
    expect(made).toHaveLength(2)
    port.bind(made[1]!).apply(pose(1, 1, 1))
    expect(made[1]!.position.toArray()).toEqual([1, 1, 1])
    engine.api.disposeAll()
  })

  test('a câmera de quem hospeda acompanha o objeto ligado e solta ao encerrar', () => {
    const { api, port, box, world, frame } = scene()
    const binding = port.bind(box)
    binding.apply(pose(10, 0, -4))
    const stop = port.follow(binding)
    frame()
    expect(world.camera.position.x).toBeCloseTo(10, 6)
    expect(world.camera.position.z).toBeCloseTo(3, 6)
    stop()
    binding.release()
    expect(() => port.follow(binding)).toThrow('vínculo válido')
    api.disposeAll()
  })

  test('a fase da apresentação roda em cada quadro, antes dos blocos da criança', () => {
    const engine = boot()
    if (!engine.port) throw new Error('A porta não foi entregue.')
    const order: string[] = []
    const world = engine.api.createScene('tela')
    engine.api.animate(world, () => order.push('criança'))
    const stop = engine.port.present(
      () => order.push('partida'),
      () => {},
    )
    engine.frame()
    engine.frame()
    expect(order).toEqual(['partida', 'criança', 'partida', 'criança'])
    stop()
    engine.frame()
    expect(order.at(-1)).toBe('criança')
    // Um erro da fase encerra só a apresentação, e quem preparou fica sabendo.
    const errors: unknown[] = []
    engine.port.present(
      () => {
        throw new Error('fase quebrada')
      },
      (error) => errors.push(error),
    )
    engine.frame()
    engine.frame()
    expect(errors).toHaveLength(1)
    engine.api.disposeAll()
  })

  test('o descarte da porta solta tudo e recusa vínculos novos', () => {
    const { api, port, box } = scene()
    const binding = port.bind(box)
    port.dispose()
    expect(() => binding.apply(pose(0, 0, 0))).toThrow()
    api.setPosition(box, 3, 3, 3)
    expect(box.position.toArray()).toEqual([3, 3, 3])
    expect(() => port.bind(box)).toThrow('não aceita mais')
    api.disposeAll()
  })
})

describe('Jogo 3D · vínculo sem bloco "a cada quadro"', () => {
  test('ligar o objeto liga o laço da cena, e a fase da partida roda nele', () => {
    const engine = boot()
    if (!engine.port) throw new Error('A porta não foi entregue.')
    const world = engine.api.createScene('tela')
    const box = engine.api.createBox(world)
    if (!box) throw new Error('Objeto ausente.')
    expect(world.renderer.loop).toBeNull()
    let frames = 0
    engine.port.present(
      () => frames++,
      () => {},
    )
    engine.port.bind(box)
    expect(world.renderer.loop).not.toBeNull()
    engine.frame()
    engine.frame()
    expect(frames).toBe(2)
    engine.api.disposeAll()
  })
})

describe('Jogo 3D · cena que não pode ser criada', () => {
  test('sem WebGL, o motor avisa a partida e devolve o erro de sempre ao projeto', () => {
    class NoWebGL {
      constructor() {
        throw new Error('Error creating WebGL context.')
      }
    }
    const engine = boot(true, NoWebGL)
    if (!engine.port) throw new Error('A porta não foi entregue.')
    const errors: Error[] = []
    engine.port.present(
      () => {},
      (error) => errors.push(error as Error),
    )
    expect(() => engine.api.createScene('tela')).toThrow('Error creating WebGL context.')
    expect(errors).toHaveLength(1)
    expect(errors[0]?.name).toBe('MultiplayerSceneUnavailable')
    expect(errors[0]?.message).toContain('WebGL está desligado ou indisponível')
    // O aviso vale uma vez: a fase já encerrou.
    expect(() => engine.api.createScene('tela')).toThrow()
    expect(errors).toHaveLength(1)
  })

  test('o jogo individual continua só com o erro de sempre', () => {
    class NoWebGL {
      constructor() {
        throw new Error('Error creating WebGL context.')
      }
    }
    const engine = boot(false, NoWebGL)
    expect(engine.port).toBeNull()
    expect(() => engine.api.createScene('tela')).toThrow('Error creating WebGL context.')
  })
})
