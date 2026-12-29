/**
 * Uma janela por jogador com o runtime REAL do Mundo 3D (`world3DRuntime`), sem navegador (MP-38).
 *
 * Segue a bancada dos testes do motor (`world-3d/__tests__/kitHarness.ts`): o runtime composto
 * roda via `new Function` com o `three` de verdade e um `WebGLRenderer` falso que só guarda o laço
 * e a câmera e conta os desenhos. Cada janela tem o próprio documento, a própria janela
 * (listeners contados), o próprio console e o próprio portão do leitor de GLB
 * (`../game3d/gltfGate.ts`), para o modelo da pessoa chegar em tempos diferentes em cada tela.
 *
 * O projeto roda como o código gerado (`runProject` com a execução gerenciada e `start`). A cena,
 * a pausa e o descarte são os do próprio runtime; a janela não mexe no texto do runtime.
 *
 * O que esta janela prova: cena, objetos, transformações, recursos e entrada. Ela NÃO renderiza;
 * pixel é conferido no Chromium (`e2e/multiplayer-adapter-world3d.spec.ts`). Só para o Bun.
 */
import * as RealThree from 'three'
import { world3dPhotoMeasure } from '../../../../world-3d/multiplayerField'
import type { World3dMapPhoto } from '../../../../world-3d/multiplayerMap'
import {
  WORLD_3D_MULTIPLAYER_VARIANTS,
  world3DMultiplayerRuntimeForVariant,
} from '../../../../world-3d/multiplayerRuntime'
import { world3DRuntime } from '../../../../world-3d/runtime'
import type { World3dHostApi } from '../../../../world-3d/runtimeContract'
import type { World3dEventTarget } from '../../world3dRuntimeBridge'
import { createModelGate } from '../game3d/gltfGate'
import { WORLD_3D_SOLO_SOURCE, world3dGeneratedScript } from './project'

type Listener = (event: Record<string, unknown>) => void

/** O que os testes usam do `window.SZWorld3D`: o de quem hospeda e um pouco da criança. */
export interface World3dTestApi extends World3dHostApi {
  start(): void
  restart(): void
  playerPos(axis: string): number
  keyDown(key: string): boolean
  groundHeight(x: number, z: number): number
  cameraMode(mode: string): void
}

export class FakeRenderer {
  loop: ((time: number) => void) | null = null
  renders = 0
  disposals = 0
  camera: RealThree.PerspectiveCamera | null = null
  scene: RealThree.Scene | null = null
  capabilities = { maxTextureSize: 2048 }
  shadowMap = { enabled: false, type: 0 }
  toneMapping = 0
  info = { memory: { geometries: 0, textures: 0 } }
  setPixelRatio() {}
  setSize() {}
  setRenderTarget() {}
  setAnimationLoop(loop: ((time: number) => void) | null) {
    this.loop = loop
  }
  render(scene?: RealThree.Scene, camera?: RealThree.Camera) {
    this.renders++
    scene?.updateMatrixWorld()
    if ((camera as RealThree.PerspectiveCamera | undefined)?.isPerspectiveCamera) {
      this.camera = camera as RealThree.PerspectiveCamera
      this.scene = scene ?? null
    }
  }
  dispose() {
    this.disposals++
  }
  forceContextLoss() {}
}

export interface KitWindow {
  readonly api: World3dTestApi
  readonly events: World3dEventTarget
  /** Avisos e erros do runtime desta janela. */
  readonly warnings: readonly string[]
  readonly renderer: () => FakeRenderer | null
  /**
   * Roda o projeto como o código gerado (`runProject` com a execução gerenciada e `start()`) e
   * resolve no aviso oficial da cena nova (`onLifecycle`), sem esperar os modelos.
   */
  run(): Promise<void>
  /** Espera o carregamento (o modelo da pessoa) terminar e o laço ligar. */
  loaded(): Promise<void>
  /** Um quadro do navegador (60 Hz), se o laço estiver ligado. */
  frame(): void
  key(code: string, type: 'keydown' | 'keyup', repeat?: boolean): void
  fire(type: string, event?: Record<string, unknown>): void
  listenerCount(): number
  /** Segura o modelo da pessoa desta janela (padrão: solto). */
  holdModels(): void
  /** Solta o segurado e espera o encaixe. */
  releaseModels(): Promise<void>
  heldModels(): number
  /** A camada de texto do Multiplayer do anfitrião nesta janela (o `hud` da ponte). */
  readonly hud: (text: string) => void
  hostHud(): string
  /** Quantos tremores de câmera a ponte pediu. */
  shakes(): number
  /** Quadros do "A cada quadro" da criança nesta janela. */
  soloFrames(): number
  /** Um global que o código da criança pôs na janela (o valor do personagem, por exemplo). */
  global(name: string): unknown
}

/** Espera microtarefas e temporizadores curtos (o encaixe do GLB e os avisos saem em promessas). */
export async function settle(rounds = 6) {
  for (let index = 0; index < rounds; index++) await new Promise((done) => setTimeout(done, 0))
}

export interface KitWindowOptions {
  /** Começa com o portão fechado (o modelo da pessoa chega só no `releaseModels`). */
  readonly holdModels?: boolean
  /** Outro código do mundo (padrão: o da fixture). */
  readonly source?: string
  /** O `.glb` da pessoa chega quebrado (o leitor recusa): o avatar fica no boneco. */
  readonly brokenModel?: boolean
  /**
   * Roda a variante Multiplayer do runtime (sem cenário) com este registrador oficial na janela,
   * como o bootstrap da prévia o instala antes do motor (Etapa 3.4).
   */
  readonly multiplayerBootstrap?: object
  /** Outra cópia do runtime individual (a do projeto Pro, no alvo `pro` do harness). */
  readonly runtime?: string
  /** Um aparelho de toque (`pointer: coarse`): o mundo desenha o próprio joystick. */
  readonly coarse?: boolean
  /**
   * O módulo das cenas (`window.SZScene3D`), como o documento do jogo o instala antes do motor
   * (MP-38): o mundo que pede `loadScene` abre o cenário do Molda por ele.
   */
  readonly scene3d?: object
  /** Roda a variante Multiplayer COMPLETA (com o cenário) em vez da sem o cenário (MP-38). */
  readonly multiplayerVariant?: string
}

export function createKitWindow(options: KitWindowOptions = {}): KitWindow {
  const listeners = new Map<string, Listener[]>()
  const renderers: FakeRenderer[] = []
  const warnings: string[] = []
  const models = createModelGate(['heroi'])
  if (options.holdModels) models.gate.hold()
  let time = 1000
  let shakes = 0
  const document = globalThis.document.implementation.createHTMLDocument('Mundo 3D')
  document.body.innerHTML = '<div data-mp-hud role="status"></div>'
  const hostLayer = document.querySelector('[data-mp-hud]')!
  const storage = new Map<string, string>()

  const add = (name: string, listener: Listener) => {
    const group = listeners.get(name) ?? []
    group.push(listener)
    listeners.set(name, group)
  }
  const remove = (name: string, listener: Listener) => {
    const group = listeners.get(name) ?? []
    const index = group.indexOf(listener)
    if (index >= 0) group.splice(index, 1)
  }

  class Renderer extends FakeRenderer {
    constructor() {
      super()
      renderers.push(this)
    }
  }

  const windowObject: Record<string, unknown> = {
    document,
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 720,
    addEventListener: add,
    removeEventListener: remove,
    matchMedia: (query: string) => ({
      matches: options.coarse === true && query === '(pointer: coarse)',
      addEventListener() {},
      removeEventListener() {},
    }),
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, String(value)),
      removeItem: (key: string) => storage.delete(key),
    },
    SZWorld3D: undefined,
    __SZGAME_ASSETS: {},
    __SZGAME_SOUNDS: {},
    __SZGAME_ASSETS_3D: options.brokenModel
      ? { heroi: { kind: 'model3d', dataUrl: 'data:model/gltf-binary;base64,Z2xURgIAAAAMAAAA' } }
      : { ...models.assets },
  }
  const consoleObject = {
    log() {},
    info() {},
    debug() {},
    warn(...parts: unknown[]) {
      warnings.push(parts.map(String).join(' '))
    },
    error(...parts: unknown[]) {
      warnings.push(`erro: ${parts.map(String).join(' ')}`)
    },
  }
  // A bancada do motor: o `three` (com o renderer falso) entra como parâmetro no lugar da linha
  // de import do módulo; o resto do runtime roda como é.
  if (options.scene3d)
    Object.defineProperty(windowObject, 'SZScene3D', { value: options.scene3d, configurable: true })
  if (options.multiplayerBootstrap)
    Object.defineProperty(windowObject, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP', {
      value: options.multiplayerBootstrap,
      configurable: true,
    })
  if (options.multiplayerBootstrap && options.runtime !== undefined)
    throw new Error('A janela Multiplayer roda só a variante com a porta nativa.')
  const runtime = options.multiplayerBootstrap
    ? world3DMultiplayerRuntimeForVariant(
        options.multiplayerVariant ?? WORLD_3D_MULTIPLAYER_VARIANTS[0]!,
      )
    : (options.runtime ?? world3DRuntime)
  const source = runtime.replace(/^import \* as THREE from 'three';\n/, '')
  new Function('THREE', 'window', 'document', 'console', source)(
    { ...RealThree, WebGLRenderer: Renderer },
    windowObject,
    document,
    consoleObject,
  )
  const api = windowObject.SZWorld3D as World3dTestApi | undefined
  if (!api) throw new Error('O runtime não montou window.SZWorld3D.')
  // Só observa: quem treme a câmera continua sendo o runtime.
  const cameraShake = api.cameraShake
  api.cameraShake = (strength, seconds) => {
    shakes++
    cameraShake(strength, seconds)
  }
  const script = world3dGeneratedScript(options.source ?? WORLD_3D_SOLO_SOURCE)

  return {
    api,
    events: { addEventListener: add, removeEventListener: remove },
    warnings,
    renderer: () => renderers[0] ?? null,
    run() {
      return new Promise<void>((resolve, reject) => {
        let settled = false
        let stop = () => {}
        const finish = () => {
          settled = true
          clearTimeout(deadline)
          stop()
        }
        const deadline = setTimeout(() => {
          if (settled) return
          finish()
          reject(new Error('O mundo não criou a cena.'))
        }, 20_000)
        // Só a cena que ainda é a vigente conta: um aviso enfileirado antes de um descarte não.
        stop = api.onLifecycle((event) => {
          if (settled) return
          if (event.type === 'dispose') {
            finish()
            reject(new Error('O mundo foi descartado durante o início.'))
          } else if (event.type === 'scene' && event.scene && event.scene === api.currentScene()) {
            finish()
            resolve()
          }
        })
        try {
          new Function('SZWorld3D', 'window', script)(api, windowObject)
        } catch (error) {
          finish()
          reject(error)
        }
      })
    },
    async loaded() {
      for (let index = 0; index < 400 && !renderers[0]?.loop; index++) await settle(1)
      if (!renderers[0]?.loop) throw new Error('O laço do mundo não ligou.')
    },
    frame() {
      time += 1000 / 60
      renderers[0]?.loop?.(time)
    },
    key(code, type, repeat = false) {
      const event = { code, key: code, repeat, target: null, preventDefault() {} }
      for (const listener of [...(listeners.get(type) ?? [])]) listener(event)
    },
    fire(type, event = {}) {
      for (const listener of [...(listeners.get(type) ?? [])]) listener(event)
    },
    listenerCount() {
      let total = 0
      for (const group of listeners.values()) total += group.length
      return total
    },
    holdModels() {
      models.gate.hold()
    },
    async releaseModels() {
      await settle(12)
      models.gate.release()
      await settle(12)
    },
    heldModels: () => models.gate.held(),
    shakes: () => shakes,
    hud: (text) => {
      hostLayer.textContent = text
    },
    hostHud: () => hostLayer.textContent ?? '',
    soloFrames: () => Number(windowObject.__szSoloFrames ?? 0),
    global: (name) => windowObject[name],
  }
}

/**
 * A foto do mundo da fixture (o mapa publicado), tirada numa janela própria e descartada, com a
 * mesma medida do script da foto (a grade do chão, as fogueiras e as pontes; lote D).
 */
export async function photographWorld(
  source = WORLD_3D_SOLO_SOURCE,
  scene3d?: object,
): Promise<World3dMapPhoto> {
  const window = createKitWindow({ source, ...(scene3d ? { scene3d } : {}) })
  const measure = world3dPhotoMeasure(window.api)
  let result: ReturnType<KitWindow['api']['exportCollisionMap']>
  let measured: World3dMapPhoto | null = null
  try {
    await window.run()
    await window.loaded()
    result = window.api.exportCollisionMap()
    // O cenário chega depois da cena (o `loadScene` é uma promessa): a foto espera o mundo pronto.
    for (let index = 0; index < 400 && !result.ok; index++) {
      await settle(1)
      window.frame()
      result = window.api.exportCollisionMap()
    }
    if (result.ok) measured = measure.finish(result.map)
  } finally {
    window.api.disposeAll()
  }
  if (!result.ok || !measured)
    throw new Error(`O mundo não foi fotografado: ${result.ok ? 'medida' : result.code}`)
  return measured
}
