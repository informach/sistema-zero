/**
 * APIs do Jogo 3D para quem hospeda o jogo (MP-36): cena vigente, ciclo de vida (pausa, recomeço,
 * descarte), quaternion e escala por eixo, cápsula e camada de apresentação.
 *
 * Runtime REAL (texto composto, `three` de verdade) com um `WebGLRenderer` falso: prova cena,
 * objetos, transformações e recursos. Pixel é conferido no Chromium.
 *
 * O leitor de GLB é o do `three`, atrás de um portão (`mock.module` só do módulo do leitor) para
 * soltar o modelo quando o teste quiser; o texto do runtime não muda.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test'
import * as RealThree from 'three'
import { GLTFLoader as RealGLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { GAME_3D_LIFECYCLE } from '#extensions'
import { makeAnimatedGlb } from '../../__tests__/three3d/assetFixtures'
import { gameThreeDRuntime } from '../runtime'
import {
  GAME_3D_HOST_API_KEYS,
  GAME_3D_PRESENTATION_MAX_OBJECTS,
  type Game3dHostApi,
  type Game3dLifecycleEvent,
  type Game3dScene,
} from '../runtimeContract'

let holding = false
const held: (() => void)[] = []
class GatedLoader extends RealGLTFLoader {
  override parse(...args: Parameters<RealGLTFLoader['parse']>) {
    const run = () => super.parse(...args)
    if (holding) held.push(run)
    else run()
  }
}
mock.module('three/addons/loaders/GLTFLoader.js', () => ({ GLTFLoader: GatedLoader }))

afterEach(() => {
  holding = false
  held.length = 0
})

const settle = async (rounds = 12) => {
  for (let index = 0; index < rounds; index++) await new Promise((done) => setTimeout(done, 0))
}

class FakeRenderer {
  loop: ((time: number) => void) | null = null
  renders = 0
  shadowMap = { enabled: false, type: 0 }
  setPixelRatio() {}
  setSize() {}
  setAnimationLoop(loop: ((time: number) => void) | null) {
    this.loop = loop
  }
  render() {
    this.renders++
  }
  dispose() {}
  forceContextLoss() {}
}

interface World extends Game3dScene {
  readonly renderer: FakeRenderer
  readonly _objects: RealThree.Object3D[]
  readonly _pickSet?: RealThree.Object3D[]
  readonly _models?: RealThree.Object3D[]
  readonly _disposed: boolean
  _mouse?: RealThree.Vector2
}

type Api = Game3dHostApi & {
  runProject(factory: () => void): void
  createScene(id: string): World
  createBox(world: World, options?: { size?: number; color?: string }): RealThree.Mesh | null
  animate(world: World, callback: (dt: number) => void): void
  dispose(world: World): void
  keyDown(code: string): boolean
  onKey(code: string, callback: () => void): void
  setRotation(object: RealThree.Object3D, x: number, y: number, z: number): void
  getRot(object: RealThree.Object3D, axis: string): number
  setScale(object: RealThree.Object3D, factor: number): void
  pickAtMouse(world: World): RealThree.Object3D | null
  gridPosition(object: RealThree.Object3D, row: number, col: number): void
  gridStep(object: RealThree.Object3D): void
  createModelFile(world: World, name: string, size: number): RealThree.Mesh | null
}

function boot(assets3d: Record<string, { kind: 'model3d'; dataUrl: string }> = {}) {
  type Listener = (event: Record<string, unknown>) => void
  const listeners = new Map<string, Set<Listener>>()
  const warnings: string[] = []
  const document = globalThis.document.implementation.createHTMLDocument('Jogo 3D')
  document.body.innerHTML = '<canvas id="tela" width="480" height="270"></canvas>'
  const win: Record<string, unknown> = {
    document,
    devicePixelRatio: 1,
    innerWidth: 800,
    innerHeight: 600,
    SZGame3D: undefined,
    __SZGAME_ASSETS: { grama: 'data:image/png;base64,iVBORw0KGgo=' },
    __SZGAME_ASSETS_3D: assets3d,
    addEventListener(name: string, listener: Listener) {
      const group = listeners.get(name) ?? new Set<Listener>()
      group.add(listener)
      listeners.set(name, group)
    },
    removeEventListener(name: string, listener: Listener) {
      listeners.get(name)?.delete(listener)
    },
  }
  const consoleObject = {
    log() {},
    info() {},
    debug() {},
    warn: (...parts: unknown[]) => warnings.push(parts.map(String).join(' ')),
    error: (...parts: unknown[]) => warnings.push(`erro: ${parts.map(String).join(' ')}`),
  }
  const body = gameThreeDRuntime.replace(/^import \* as THREE from 'three';\s*/, '')
  new Function('THREE', 'window', 'document', 'console', body)(
    { ...RealThree, WebGLRenderer: FakeRenderer },
    win,
    document,
    consoleObject,
  )
  const api = win.SZGame3D as Api
  let time = 1000
  return {
    api,
    warnings,
    canvas: document.getElementById('tela')!,
    events(): Game3dLifecycleEvent[] {
      const list: Game3dLifecycleEvent[] = []
      api.onLifecycle((event) => list.push(event))
      return list
    },
    frame() {
      time += 1000 / 60
      const scene = api.currentScene() as World | null
      scene?.renderer.loop?.(time)
    },
    key(code: string, type: 'keydown' | 'keyup') {
      for (const listener of [...(listeners.get(type) ?? [])])
        listener({ code, key: code, repeat: false, target: null, preventDefault() {} })
    },
  }
}

const kinds = (events: readonly Game3dLifecycleEvent[]) => events.map((event) => event.type)

describe('Jogo 3D · contrato das APIs de quem hospeda o jogo', () => {
  test('as chaves do contrato existem no runtime real e o ciclo de vida da prévia as usa', () => {
    const { api } = boot()
    for (const key of GAME_3D_HOST_API_KEYS) expect(typeof api[key], key).toBe('function')
    expect(GAME_3D_LIFECYCLE.pauseMethod).toBe('pause')
    expect(GAME_3D_LIFECYCLE.resumeMethod).toBe('resume')
    expect(GAME_3D_LIFECYCLE.restartMethod).toBe('restart')
    expect(GAME_3D_LIFECYCLE.disposeMethod).toBe('disposeAll')
  })
})

describe('MP-36 · revisão da integração do motor', () => {
  test('escala do anfitrião preserva medidas positivas sem o clamp didático da criança', () => {
    const { api } = boot()
    const world = api.createScene('tela')
    const box = api.createBox(world)
    if (!box) throw new Error('Objeto ausente.')
    expect(api.setScaleXYZ(box, 0.0001, 2000, 1)).toBe(true)
    expect(box.scale.toArray()).toEqual([0.0001, 2000, 1])
    api.disposeAll()
  })

  test('cápsulas da apresentação preservam medidas autorizadas pequenas e grandes', () => {
    const { api } = boot()
    const world = api.createScene('tela')
    const layer = api.createPresentationLayer(world)
    if (!layer) throw new Error('Camada ausente.')
    for (const [radius, height] of [
      [0.0001, 0.0005],
      [1500, 6000],
    ]) {
      const capsule = layer.createCapsule({ radius, height })
      if (!capsule) throw new Error('Cápsula ausente.')
      const bounds = new RealThree.Box3().setFromObject(capsule).getSize(new RealThree.Vector3())
      expect(bounds.x).toBeCloseTo(radius! * 2, 6)
      expect(bounds.y).toBeCloseTo(height!, 6)
    }
    api.disposeAll()
  })
  test('quaternion com números finitos grandes normaliza sem virar um giro nulo', () => {
    const { api } = boot()
    const scene = api.createScene('tela')
    const box = api.createBox(scene)
    if (!box) throw new Error('Objeto ausente.')
    expect(api.setQuaternion(box, Number.MAX_VALUE, Number.MAX_VALUE, 0, 0)).toBe(true)
    expect(box.quaternion.length()).toBeCloseTo(1, 12)
    expect(box.quaternion.x).toBeCloseTo(Math.SQRT1_2, 12)
    api.disposeAll()
  })
  test('o primeiro descarte avisa mesmo quando a fábrica falhou antes de criar uma cena', () => {
    const { api, events } = boot()
    const notices = events()
    api.runProject(() => {
      throw new Error('injected factory failure')
    })
    api.disposeAll()
    api.disposeAll()
    expect(kinds(notices)).toEqual(['dispose'])
  })

  test('recomeço enfileirado da execução descartada não reinicia o projeto seguinte', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    await settle()
    api.restart()
    api.disposeAll()
    let runs = 0
    api.runProject(() => {
      runs++
      api.createScene('tela')
    })
    await settle()
    expect(runs).toBe(1)
    api.disposeAll()
  })

  test('camadas vazias também têm orçamento e devolvem a vaga no descarte', () => {
    const { api } = boot()
    const scene = api.createScene('tela')
    const layers = Array.from({ length: GAME_3D_PRESENTATION_MAX_OBJECTS }, () =>
      api.createPresentationLayer(scene),
    )
    try {
      expect(layers.every(Boolean)).toBe(true)
      expect(api.createPresentationLayer(scene)).toBeNull()
      layers[0]?.dispose()
      expect(api.createPresentationLayer(scene)).not.toBeNull()
    } finally {
      api.disposeAll()
    }
  })
})

describe('Jogo 3D · cena vigente', () => {
  test('null antes da criação; a cena do projeto; nova no recomeço; a antiga nunca volta', async () => {
    const harness = boot()
    const { api } = harness
    const events = harness.events()
    expect(api.currentScene() === null).toBe(true)
    const seen: World[] = []
    api.runProject(() => {
      const world = api.createScene('tela')
      seen.push(world)
      api.animate(world, () => {})
    })
    expect(api.currentScene() === seen[0]).toBe(true)
    await settle()
    expect(kinds(events)).toEqual(['scene'])
    expect(events[0]!.scene === seen[0]).toBe(true)
    for (let round = 0; round < 3; round++) {
      api.restart()
      await settle()
    }
    expect(seen).toHaveLength(4)
    expect(api.currentScene() === seen[3]).toBe(true)
    expect(seen.slice(0, 3).every((world) => world._disposed)).toBe(true)
    // Um aviso por recomeço, sem 'scene' no meio (as cenas que saem e a que entra).
    expect(kinds(events)).toEqual(['scene', 'restart', 'restart', 'restart'])
    expect(events.at(-1)!.scene === seen[3]).toBe(true)
  })

  test('troca de cena pelo projeto e descarte da cena: um aviso por mudança', async () => {
    const harness = boot()
    const { api } = harness
    const events = harness.events()
    let first: World | null = null
    api.runProject(() => {
      first = api.createScene('tela')
    })
    await settle()
    // O projeto recria a cena no mesmo canvas: a anterior sai e a nova vira a vigente.
    const second = api.createScene('tela')
    await settle()
    expect(first!._disposed).toBe(true)
    expect(api.currentScene() === second).toBe(true)
    api.dispose(second)
    await settle()
    expect(api.currentScene() === null).toBe(true)
    expect(kinds(events)).toEqual(['scene', 'scene', 'scene'])
    expect(events.map((event) => event.scene)).toEqual([first, second, null])
  })

  test('fábrica que falha antes de criar a cena: recomeço com cena null; a velha não volta', async () => {
    const harness = boot()
    const { api, warnings } = harness
    const events = harness.events()
    let runs = 0
    let old: World | null = null
    api.runProject(() => {
      runs++
      if (runs > 1) throw new Error('quebrou')
      old = api.createScene('tela')
    })
    await settle()
    api.restart()
    await settle()
    expect(api.currentScene() === null).toBe(true)
    expect(old!._disposed).toBe(true)
    expect(kinds(events)).toEqual(['scene', 'restart'])
    expect(events[1]!.scene === null).toBe(true)
    expect(warnings.some((text) => text.includes('Ao iniciar'))).toBe(true)
  })

  test('fábrica que cria a cena e depois falha: a cena nova é a vigente', async () => {
    const harness = boot()
    const { api } = harness
    const events = harness.events()
    let runs = 0
    const created: World[] = []
    api.runProject(() => {
      runs++
      created.push(api.createScene('tela'))
      if (runs > 1) throw new Error('quebrou depois')
    })
    await settle()
    api.restart()
    await settle()
    expect(api.currentScene() === created[1]).toBe(true)
    expect(kinds(events)).toEqual(['scene', 'restart'])
  })

  test('descarte geral avisa uma vez e a cena vigente some', async () => {
    const harness = boot()
    const { api } = harness
    const events = harness.events()
    api.runProject(() => {
      api.createScene('tela')
    })
    await settle()
    api.disposeAll()
    api.disposeAll()
    await settle()
    expect(api.currentScene() === null).toBe(true)
    expect(kinds(events)).toEqual(['scene', 'dispose'])
  })
})

describe('Jogo 3D · ciclo de vida sem reentrância', () => {
  test('quem escuta e pausa dentro de um aviso recebe a pausa DEPOIS, sem aviso aninhado', async () => {
    const harness = boot()
    const { api } = harness
    const order: string[] = []
    api.onLifecycle((event) => {
      order.push(`a:${event.type}`)
      if (event.type === 'restart') api.pause()
    })
    api.onLifecycle((event) => order.push(`b:${event.type}`))
    api.runProject(() => {
      api.createScene('tela')
    })
    await settle()
    api.restart()
    await settle()
    expect(order).toEqual(['a:scene', 'b:scene', 'a:restart', 'b:restart', 'a:pause', 'b:pause'])
  })

  test('um ouvinte que lança erro não para os outros nem vira erro da criança', async () => {
    const harness = boot()
    const { api, warnings } = harness
    const got: string[] = []
    api.onLifecycle(() => {
      throw new Error('falha de quem hospeda')
    })
    api.onLifecycle((event) => got.push(event.type))
    api.runProject(() => {
      api.createScene('tela')
    })
    await settle()
    api.pause()
    expect(got).toEqual(['scene', 'pause'])
    expect(warnings.some((text) => text.includes('ciclo de vida'))).toBe(true)
    expect(warnings.some((text) => text.includes('Ao iniciar'))).toBe(false)
  })

  test('cancelar a escuta para os avisos', async () => {
    const harness = boot()
    const { api } = harness
    const got: string[] = []
    const stop = api.onLifecycle((event) => got.push(event.type))
    stop()
    stop()
    api.pause()
    expect(got).toEqual([])
  })
})

describe('Jogo 3D · pausa do anfitrião', () => {
  test('solta as teclas, ignora teclado e clique, congela laços e continua desenhando', async () => {
    const harness = boot()
    const { api, canvas } = harness
    const events = harness.events()
    let frames = 0
    let keyHandler = 0
    let clicks = 0
    let world: World | null = null
    api.runProject(() => {
      world = api.createScene('tela')
      api.animate(world, () => {
        frames++
      })
      api.onKey('Space', () => {
        keyHandler++
      })
      ;(api as unknown as { onCanvasClick(fn: () => void): void }).onCanvasClick(() => {
        clicks++
      })
    })
    await settle()
    harness.key('ArrowLeft', 'keydown')
    harness.frame()
    harness.frame()
    expect(api.keyDown('ArrowLeft')).toBe(true)
    const playing = frames
    expect(playing).toBeGreaterThan(0)
    // Antes da pausa, o clique e a tecla da criança funcionam.
    canvas.dispatchEvent(new globalThis.Event('pointerdown'))
    expect(clicks).toBe(1)
    api.pause()
    api.pause()
    expect(api.isPaused()).toBe(true)
    expect(api.keyDown('ArrowLeft')).toBe(false)
    harness.key('Space', 'keydown')
    expect(api.keyDown('Space')).toBe(false)
    canvas.dispatchEvent(new globalThis.Event('pointerdown'))
    const renders = world!.renderer.renders
    harness.frame()
    harness.frame()
    expect(frames).toBe(playing)
    expect(world!.renderer.renders).toBe(renders + 2)
    expect(keyHandler).toBe(0)
    expect(clicks).toBe(1)
    api.resume()
    api.resume()
    harness.key('Space', 'keyup')
    harness.key('Space', 'keydown')
    harness.frame()
    expect(frames).toBe(playing + 1)
    expect(keyHandler).toBe(1)
    expect(kinds(events)).toEqual(['scene', 'pause', 'resume'])
  })

  test('o recomeço durante a pausa continua pausado (a pausa é do anfitrião)', async () => {
    const harness = boot()
    const { api } = harness
    let frames = 0
    api.runProject(() => {
      const world = api.createScene('tela')
      api.animate(world, () => {
        frames++
      })
    })
    await settle()
    api.pause()
    api.restart()
    await settle()
    harness.frame()
    expect(frames).toBe(0)
    api.resume()
    harness.frame()
    expect(frames).toBe(1)
  })
})

describe('Jogo 3D · quaternion e escala por eixo', () => {
  test('quaternion unitário entra exato (o do kernel, em 32 bits); o resto é normalizado', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const box = api.createBox(api.currentScene() as World)!
    // Um giro do kernel guardado em 32 bits: tamanho 1 até a 7ª casa, não exato.
    const kernel: [number, number, number, number] = [
      0,
      Math.fround(Math.sin(Math.PI / 12)),
      0,
      Math.fround(Math.cos(Math.PI / 12)),
    ]
    expect(Math.hypot(...kernel)).not.toBe(1)
    expect(api.setQuaternion(box, kernel[0]!, kernel[1]!, kernel[2]!, kernel[3]!)).toBe(true)
    expect(api.getQuaternion(box)).toEqual(kernel)
  })

  test('quaternion normalizado; não finito ou nulo recusado sem mudar o objeto', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const box = api.createBox(api.currentScene() as World)!
    expect(api.setQuaternion(box, 0, 2, 0, 2)).toBe(true)
    expect(api.getQuaternion(box)!.map((value) => Number(value.toFixed(12)))).toEqual([
      0,
      Number(Math.SQRT1_2.toFixed(12)),
      0,
      Number(Math.SQRT1_2.toFixed(12)),
    ])
    const before = api.getQuaternion(box)
    for (const bad of [
      [Number.NaN, 0, 0, 1],
      [0, Number.POSITIVE_INFINITY, 0, 1],
      [0, 0, 0, 0],
      ['1', 0, 0, 1],
    ] as unknown as [number, number, number, number][]) {
      expect(api.setQuaternion(box, ...bad)).toBe(false)
      expect(api.getQuaternion(box)).toEqual(before)
    }
  })

  test('convenção dos eixos: giro de 90° em y leva a frente (+z) para +x, igual ao setRotation', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const world = api.currentScene() as World
    const byQuaternion = api.createBox(world)!
    const byDegrees = api.createBox(world)!
    api.setQuaternion(byQuaternion, 0, Math.sin(Math.PI / 4), 0, Math.cos(Math.PI / 4))
    api.setRotation(byDegrees, 0, 90, 0)
    const forward = (object: RealThree.Object3D) =>
      new RealThree.Vector3(0, 0, 1).applyQuaternion(object.quaternion).toArray()
    const turned = forward(byQuaternion)
    const degrees = forward(byDegrees)
    for (let axis = 0; axis < 3; axis++) {
      expect(turned[axis]!).toBeCloseTo([1, 0, 0][axis]!, 12)
      expect(degrees[axis]!).toBeCloseTo(turned[axis]!, 12)
    }
    expect(api.getRot(byQuaternion, 'y')).toBeCloseTo(90, 9)
  })

  test('rotação espelhada: -q é o mesmo giro; escala negativa (que espelharia) é recusada', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const world = api.currentScene() as World
    const box = api.createBox(world)!
    const half = Math.sin(Math.PI / 8)
    const whole = Math.cos(Math.PI / 8)
    api.setQuaternion(box, 0, half, 0, whole)
    const one = new RealThree.Vector3(1, 0, 0).applyQuaternion(box.quaternion)
    api.setQuaternion(box, -0, -half, -0, -whole)
    const other = new RealThree.Vector3(1, 0, 0).applyQuaternion(box.quaternion)
    for (let axis = 0; axis < 3; axis++)
      expect(one.getComponent(axis)).toBeCloseTo(other.getComponent(axis), 12)
    expect(api.setScaleXYZ(box, 1, 2, 3)).toBe(true)
    expect(box.scale.toArray()).toEqual([1, 2, 3])
    for (const bad of [
      [-1, 1, 1],
      [1, 0, 1],
      [1, 1, Number.NaN],
      [Number.POSITIVE_INFINITY, 1, 1],
    ]) {
      expect(api.setScaleXYZ(box, bad[0]!, bad[1]!, bad[2]!)).toBe(false)
      expect(box.scale.toArray()).toEqual([1, 2, 3])
    }
    // Determinante positivo: o objeto nunca fica espelhado.
    expect(
      new RealThree.Matrix4().compose(box.position, box.quaternion, box.scale).determinant(),
    ).toBeGreaterThan(0)
    // A escala uniforme da criança continua igual.
    api.setScale(box, 2)
    expect(box.scale.toArray()).toEqual([2, 2, 2])
  })
})

describe('Jogo 3D · cápsula', () => {
  test('raio e altura total, em pé; geometria compartilhada pelas mesmas medidas', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const world = api.currentScene() as World
    const a = api.createCapsule(world, { radius: 0.35, height: 1.5 }) as RealThree.Mesh
    const b = api.createCapsule(world, { radius: 0.35, height: 1.5 }) as RealThree.Mesh
    expect(a.geometry).toBeInstanceOf(RealThree.CapsuleGeometry)
    expect(a.geometry === b.geometry).toBe(true)
    a.geometry.computeBoundingBox()
    const box = a.geometry.boundingBox!
    expect(box.max.y - box.min.y).toBeCloseTo(1.5, 6)
    expect(box.max.x - box.min.x).toBeCloseTo(0.7, 2)
    // Altura menor que o diâmetro vira uma esfera (as duas pontas).
    const ball = api.createCapsule(world, { radius: 0.5, height: 0.2 }) as RealThree.Mesh
    ball.geometry.computeBoundingBox()
    expect(ball.geometry.boundingBox!.max.y - ball.geometry.boundingBox!.min.y).toBeCloseTo(1, 6)
  })
})

describe('Jogo 3D · camada de apresentação', () => {
  test('fora da contagem, da mira e do clique do projeto; com teto próprio', async () => {
    const { api, warnings } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const world = api.currentScene() as World
    const layer = api.createPresentationLayer(world, { budget: 5 })!
    const root = layer.createModel()!
    const part = layer.createBox({ size: 1, color: '#ff0000' })!
    expect(layer.add(root, part)).toBe(true)
    expect(world._objects.includes(part)).toBe(false)
    expect((world._pickSet ?? []).includes(part)).toBe(false)
    expect((world._models ?? []).includes(root)).toBe(false)
    expect(layer.count()).toBe(2)
    // Na frente da câmera: a mira da criança atravessa a peça da camada.
    world._mouse = new RealThree.Vector2(0, 0)
    expect(api.pickAtMouse(world) === null).toBe(true)
    const kid = api.createBox(world, { size: 1 })!
    expect(api.pickAtMouse(world) === kid).toBe(true)
    for (let index = 0; index < 3; index++) expect(layer.createBox() === null).toBe(false)
    expect(layer.createBox() === null).toBe(true)
    expect(warnings.some((text) => text.includes('limite de objetos desta cena'))).toBe(true)
    // O projeto continua com as suas 300 vagas.
    let created = 1
    while (api.createBox(world)) created++
    expect(created).toBe(300)
  })

  test('o teto de apresentação vale para a cena inteira, somando as camadas', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const world = api.currentScene() as World
    const first = api.createPresentationLayer(world)!
    const second = api.createPresentationLayer(world)!
    let made = 0
    while (first.createBox() && made < 1000) made++
    expect(made).toBe(GAME_3D_PRESENTATION_MAX_OBJECTS)
    expect(second.createBox() === null).toBe(true)
    first.dispose()
    expect(second.createBox() === null).toBe(false)
  })

  test('recursos: remover não descarta geometria, material nem textura de outro', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const world = api.currentScene() as World
    const kid = api.createBox(world, { size: 1 })!
    const layer = api.createPresentationLayer(world)!
    const a = layer.createBox({ size: 1 }) as RealThree.Mesh
    const b = layer.createBox({ size: 1 }) as RealThree.Mesh
    api.setTexture(a, 'grama', 1)
    api.setTexture(b, 'grama', 1)
    expect(a.geometry === kid.geometry && b.geometry === kid.geometry).toBe(true)
    const disposed: string[] = []
    a.geometry.addEventListener('dispose', () => disposed.push('geometria'))
    ;(a.material as RealThree.Material).addEventListener('dispose', () =>
      disposed.push('material a'),
    )
    ;(b.material as RealThree.Material).addEventListener('dispose', () =>
      disposed.push('material b'),
    )
    ;(a.material as RealThree.MeshStandardMaterial).map!.addEventListener('dispose', () =>
      disposed.push('textura'),
    )
    expect(layer.remove(a)).toBe(true)
    expect(layer.remove(a)).toBe(false)
    expect(disposed).toEqual(['material a'])
    layer.dispose()
    expect(disposed).toEqual(['material a', 'material b'])
    expect(kid.parent === world.scene).toBe(true)
    expect(layer.alive()).toBe(false)
    expect(layer.createBox() === null).toBe(true)
  })

  test('GLB tardio: o objeto removido antes do arquivo chegar não recebe o modelo', async () => {
    const { api, warnings } = boot({
      moeda: { kind: 'model3d', dataUrl: makeAnimatedGlb('moeda') },
    })
    api.runProject(() => {
      api.createScene('tela')
    })
    const world = api.currentScene() as World
    const layer = api.createPresentationLayer(world)!
    holding = true
    const early = layer.createModelFile('moeda', 0.8)!
    const late = layer.createModelFile('moeda', 0.8)!
    await settle()
    expect(held.length).toBeGreaterThan(0)
    layer.remove(early)
    holding = false
    for (const run of held.splice(0)) run()
    await settle(20)
    expect(early.children).toHaveLength(0)
    expect(late.userData.sz.modelLoaded).toBe(true)
    expect(world._objects.includes(late)).toBe(false)
    expect(warnings).toEqual([])
  })

  test('a camada morre com a cena: recomeço descarta os objetos e recusa novos', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const world = api.currentScene() as World
    const layer = api.createPresentationLayer(world)!
    const box = layer.createBox()! as RealThree.Mesh
    let geometryDisposed = 0
    box.geometry.addEventListener('dispose', () => geometryDisposed++)
    api.restart()
    await settle()
    expect(world._disposed).toBe(true)
    expect(geometryDisposed).toBe(1)
    expect(layer.alive()).toBe(false)
    expect(layer.createBox() === null).toBe(true)
    expect(layer.remove(box)).toBe(false)
    expect(api.createPresentationLayer(world) === null).toBe(true)
    const next = api.createPresentationLayer(api.currentScene()!)!
    expect(next.createBox() === null).toBe(false)
  })

  test('a câmera que segue e as funções de sempre valem para objetos da camada', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const world = api.currentScene() as World
    const layer = api.createPresentationLayer(world)!
    const hero = layer.createCapsule({ radius: 0.35, height: 1.5 })!
    api.setPosition(hero, 3, 0.75, -2)
    api.cameraDistance(world, 7, 4)
    api.cameraMode(world, 'longe', hero)
    expect(world.camera.position.toArray()).toEqual([3, 4.75, 5])
    api.setVisible(hero, 'hide')
    expect(hero.visible).toBe(false)
    expect(api.setScaleXYZ(hero, 1, 1, 1)).toBe(true)
  })
})

describe('Jogo 3D · câmera de quem hospeda e fim da execução', () => {
  test('a câmera de quem hospeda acompanha por cima do modo do projeto e o devolve intacto', async () => {
    const harness = boot()
    const { api } = harness
    let kid: RealThree.Mesh | null = null
    api.runProject(() => {
      const world = api.createScene('tela')
      kid = api.createBox(world, { size: 1 })
      api.cameraMode(world, 'isometrica', kid!)
      api.animate(world, () => {})
    })
    await settle()
    const world = api.currentScene() as World & {
      _cameraMode: string
      _camDistance?: unknown
    }
    harness.frame()
    const projectCamera = world.camera
    const mode = world._cameraMode
    expect(mode).toBe('isometric')
    const layer = api.createPresentationLayer(world)!
    const hero = layer.createCapsule({ radius: 0.35, height: 1.5 })!
    api.setPosition(hero, 3, 0.75, -2)
    expect(api.hostFollowCamera(world, hero, { distance: 7, height: 4 })).toBe(true)
    harness.frame()
    // A câmera mostra o herói de quem hospeda; o modo e a câmera do projeto não mudaram.
    expect(world.camera.position.toArray()).toEqual([3, 4.75, 5])
    expect(world._cameraMode).toBe(mode)
    expect(world.camera === projectCamera).toBe(true)
    expect(world._camDistance === undefined).toBe(true)
    api.setPosition(hero, 5, 0.75, -2)
    harness.frame()
    expect(world.camera.position.toArray()).toEqual([5, 4.75, 5])
    // Solta: o modo isométrico do projeto volta a seguir o objeto da criança.
    expect(api.releaseHostCamera(world)).toBe(true)
    expect(api.releaseHostCamera(world)).toBe(false)
    harness.frame()
    const before = world.camera.position.clone()
    api.setPosition(kid!, 6, 0, 6)
    harness.frame()
    expect(world.camera.position.equals(before)).toBe(false)
    expect(world._cameraMode).toBe(mode)
  })

  test('num projeto de câmera manual, soltar devolve a pose de antes', async () => {
    const harness = boot()
    const { api } = harness
    api.runProject(() => {
      const world = api.createScene('tela')
      api.setCameraPosition(world, 0, 9, 16)
      api.animate(world, () => {})
    })
    await settle()
    const world = api.currentScene() as World
    const pose = { p: world.camera.position.toArray(), q: world.camera.quaternion.toArray() }
    const layer = api.createPresentationLayer(world)!
    const hero = layer.createBox()!
    api.hostFollowCamera(world, hero)
    harness.frame()
    expect(world.camera.position.toArray()).not.toEqual(pose.p)
    api.releaseHostCamera(world)
    harness.frame()
    expect(world.camera.position.toArray()).toEqual(pose.p)
    expect(world.camera.quaternion.toArray()).toEqual(pose.q)
  })

  test('um recomeço que estava na fila não roda depois do descarte geral', async () => {
    const harness = boot()
    const { api } = harness
    const events = harness.events()
    let runs = 0
    api.runProject(() => {
      runs++
      api.createScene('tela')
    })
    await settle()
    api.restart()
    api.disposeAll()
    await settle()
    expect(runs).toBe(1)
    expect(api.currentScene() === null).toBe(true)
    expect(kinds(events)).toEqual(['scene', 'dispose'])
    // Um projeto novo (runProject) volta a funcionar, e o recomeço também.
    api.runProject(() => {
      runs++
      api.createScene('tela')
    })
    api.restart()
    await settle()
    expect(runs).toBe(3)
    expect(api.currentScene() === null).toBe(false)
  })

  test('o descarte geral encerra a pausa do anfitrião', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    api.pause()
    api.disposeAll()
    expect(api.isPaused()).toBe(false)
  })

  test('na pausa, as setas não enfileiram passos em grade (nada anda depois da retomada)', async () => {
    const harness = boot()
    const { api } = harness
    let hero: RealThree.Mesh | null = null
    api.runProject(() => {
      const world = api.createScene('tela')
      hero = api.createBox(world)
      api.gridPosition(hero!, 0, 0)
      api.animate(world, () => api.gridStep(hero!))
    })
    await settle()
    harness.frame()
    api.pause()
    harness.key('ArrowRight', 'keydown')
    harness.key('ArrowRight', 'keyup')
    harness.key('ArrowRight', 'keydown')
    harness.key('ArrowRight', 'keyup')
    api.resume()
    for (let frame = 0; frame < 120; frame++) harness.frame()
    expect(hero!.position.x).toBe(0)
    // Fora da pausa, a mesma seta anda um passo.
    harness.key('ArrowRight', 'keydown')
    for (let frame = 0; frame < 120; frame++) harness.frame()
    expect(hero!.position.x).toBeGreaterThan(0.5)
  })

  test('a camada recusa juntar um modelo dentro da própria peça (ciclo)', async () => {
    const { api } = boot()
    api.runProject(() => {
      api.createScene('tela')
    })
    const layer = api.createPresentationLayer(api.currentScene()!)!
    const model = layer.createModel()!
    const part = layer.createBox()!
    expect(layer.add(model, part)).toBe(true)
    expect(layer.add(part, model)).toBe(false)
    expect(model.parent === part).toBe(false)
    expect(layer.remove(model)).toBe(true)
    expect(layer.count()).toBe(0)
  })
})
