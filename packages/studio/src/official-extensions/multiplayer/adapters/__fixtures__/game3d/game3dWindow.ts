/**
 * Uma janela por jogador com o runtime REAL do Jogo 3D (`gameThreeDRuntime`), sem navegador.
 *
 * Segue o molde dos testes do motor (`game-3d/__tests__/runtimeLifecycle.test.ts`): o texto do
 * runtime roda via `new Function` com o `three` de verdade e um `WebGLRenderer` falso que só guarda
 * o laço de animação e conta os desenhos. Cada janela tem o próprio documento (canvas e HUD), o
 * próprio console e o próprio portão do leitor de GLB, para soltar os modelos em tempos diferentes
 * em cada tela.
 *
 * O que esta janela prova: cena, objetos, transformações, recursos e entrada. Ela NÃO renderiza;
 * pixel é conferido no Chromium (`e2e/multiplayer-adapter-game3d.spec.ts`).
 *
 * O projeto roda só a parte individual: o `mp.*` do runtime fecha de propósito até a ponte e o SDK
 * das MP-21/22.
 */
import * as RealThree from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { gameThreeDRuntime } from '../../../../game-3d/runtime'
import type { Game3dBridgeApi, Game3dEventTarget, Game3dWorld } from '../../game3dRuntimeBridge'
import { GAME_3D_SOLO_FACTORY } from './project'

type Listener = (event: Record<string, unknown>) => void

/** A cena do motor, com os campos que os testes leem (registro interno do runtime). */
export interface RuntimeScene extends Game3dWorld {
  readonly scene: RealThree.Scene
  readonly camera: RealThree.Camera
  readonly renderer: FakeRenderer
  readonly _objects: RealThree.Object3D[]
  readonly _models?: RealThree.Object3D[]
  readonly _disposed: boolean
}

/** A API do runtime vista pelos testes: o recorte da ponte e o que o projeto usa. */
export interface Game3dTestApi extends Game3dBridgeApi {
  runProject(factory: () => void): void
  disposeAll(): void
  keyDown(code: string): boolean
  setTexture(object: RealThree.Object3D, name: string, repeat?: number): void
  hudText(corner: string, value: string): void
  createScene(canvasId: string): RuntimeScene
}

export class FakeRenderer {
  loop: ((time: number) => void) | null = null
  renders = 0
  disposals = 0
  shadowMap = { enabled: false, type: 0 }
  constructor(readonly options: { canvas?: unknown } = {}) {}
  setPixelRatio() {}
  setSize() {}
  setAnimationLoop(loop: ((time: number) => void) | null) {
    this.loop = loop
  }
  render() {
    this.renders++
  }
  dispose() {
    this.disposals++
  }
  forceContextLoss() {}
}

export interface Game3dWindow {
  readonly api: Game3dTestApi
  readonly events: Game3dEventTarget
  /** Avisos e erros do runtime desta janela. */
  readonly warnings: readonly string[]
  readonly soloFactory: () => void
  /** Roda o projeto como o anfitrião do Estúdio: `runProject(fábrica)`. */
  run(wrap?: (factory: () => void) => () => void): void
  /** A cena atual do projeto (o que a fixture entrega ao anfitrião). */
  scene(): RuntimeScene | null
  /** Um quadro do navegador em todas as cenas vivas desta janela. */
  frame(): void
  key(code: string, type: 'keydown' | 'keyup', repeat?: boolean): void
  fire(type: string, event?: Record<string, unknown>): void
  listenerCount(): number
  /** Segura os modelos GLB que começarem a carregar (padrão: soltos). */
  holdModels(): void
  /** Espera os modelos começarem a ler, solta os segurados e os próximos e espera o encaixe. */
  releaseModels(): Promise<void>
  /** Quantos modelos esperam no portão. */
  heldModels(): number
  /** Textos do HUD DO JOGO (o `hudText` da criança) nesta janela. */
  hudTexts(): string[]
  /** A camada de texto do Multiplayer do anfitrião nesta janela (o `hud` da ponte). */
  readonly hud: (text: string) => void
  /** O texto atual da camada do anfitrião. */
  hostHud(): string
  /** Quantos tremores de câmera o runtime recebeu. */
  shakes(): number
}

/** Espera microtarefas e temporizadores curtos (o encaixe do GLB sai em promessas). */
export async function settle(rounds = 6) {
  for (let index = 0; index < rounds; index++) await new Promise((done) => setTimeout(done, 0))
}

export function createGame3dWindow(
  assets3d: Readonly<Record<string, { kind: 'model3d'; dataUrl: string }>> = {},
  images: Readonly<Record<string, string>> = {},
): Game3dWindow {
  const listeners = new Map<string, Listener[]>()
  const renderers: FakeRenderer[] = []
  const warnings: string[] = []
  const gate: (() => void)[] = []
  let holding = false
  let time = 1000
  let shakes = 0
  const document = globalThis.document.implementation.createHTMLDocument('Jogo 3D')
  document.body.innerHTML =
    '<canvas id="palco" width="480" height="270"></canvas><div data-mp-hud role="status"></div>'
  const hostLayer = document.querySelector('[data-mp-hud]')!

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

  /** O leitor real de GLB, atrás de um portão desta janela. */
  class GatedLoader extends GLTFLoader {
    override parse(...args: Parameters<GLTFLoader['parse']>) {
      const run = () => super.parse(...args)
      if (holding) gate.push(run)
      else run()
    }
  }

  class Renderer extends FakeRenderer {
    constructor(options: { canvas?: unknown } = {}) {
      super(options)
      renderers.push(this)
    }
  }

  const windowObject: Record<string, unknown> = {
    document,
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 720,
    performance: { now: () => time },
    addEventListener: add,
    removeEventListener: remove,
    SZGame3D: undefined,
    __SZGAME_ASSETS: images,
    __SZGAME_ASSETS_3D: assets3d,
    __gltfModule: Promise.resolve({ GLTFLoader: GatedLoader }),
    __mpScene: null,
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
  const source = gameThreeDRuntime
    .replace(/^import \* as THREE from 'three';\s*/, '')
    .replace("import('three/addons/loaders/GLTFLoader.js')", 'window.__gltfModule')
  if (source === gameThreeDRuntime) throw new Error('O runtime do Jogo 3D mudou de formato.')
  const THREE = { ...RealThree, WebGLRenderer: Renderer }
  new Function('THREE', 'window', 'document', 'console', source)(
    THREE,
    windowObject,
    document,
    consoleObject,
  )
  const api = windowObject.SZGame3D as Game3dTestApi | undefined
  if (!api) throw new Error('O runtime não montou window.SZGame3D.')
  // Só observa: quem treme a câmera continua sendo o runtime.
  const cameraShake = api.cameraShake
  api.cameraShake = (strength, seconds) => {
    shakes++
    cameraShake(strength, seconds)
  }
  const soloFactory = new Function('window', `return (${GAME_3D_SOLO_FACTORY})`)(
    windowObject,
  ) as () => void

  return {
    api,
    events: { addEventListener: add, removeEventListener: remove },
    warnings,
    soloFactory,
    run(wrap) {
      api.runProject(wrap ? wrap(soloFactory) : soloFactory)
    },
    scene: () => windowObject.__mpScene as RuntimeScene | null,
    frame() {
      time += 1000 / 60
      for (const renderer of renderers) renderer.loop?.(time)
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
      holding = true
    },
    async releaseModels() {
      await settle(12)
      holding = false
      for (const run of gate.splice(0)) run()
      await settle(12)
    },
    heldModels: () => gate.length,
    hudTexts: () =>
      [...document.querySelectorAll('[data-szr-panel="texto"]')].map(
        (element) => element.textContent ?? '',
      ),
    shakes: () => shakes,
    hud: (text) => {
      hostLayer.textContent = text
    },
    hostHud: () => hostLayer.textContent ?? '',
  }
}
