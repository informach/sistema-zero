/**
 * Uma janela por jogador com o runtime REAL do Jogo 3D (`gameThreeDRuntime`), sem navegador.
 *
 * Segue o molde dos testes do motor (`game-3d/__tests__/runtimeLifecycle.test.ts`): o runtime
 * composto roda via `new Function` com o `three` de verdade e um `WebGLRenderer` falso que só
 * guarda o laço de animação e conta os desenhos. Cada janela tem o próprio documento (canvas, HUD
 * do jogo e a camada de texto do anfitrião), o próprio console e o próprio portão do leitor de GLB
 * (`gltfGate.ts`), para soltar os modelos em tempos diferentes em cada tela.
 *
 * A cena vigente, a pausa, o recomeço e o descarte são os do próprio runtime (`currentScene`,
 * `pause`, `restart`, `disposeAll`): a janela não guarda cena nem mexe no texto do runtime.
 *
 * O que esta janela prova: cena, objetos, transformações, recursos e entrada. Ela NÃO renderiza;
 * pixel é conferido no Chromium (`e2e/multiplayer-adapter-game3d.spec.ts`). Só para o Bun.
 *
 * O projeto roda só a parte individual: o `mp.*` do runtime fecha de propósito até a ponte e o SDK
 * das MP-21/22.
 */
import * as RealThree from 'three'
import { gameThreeDRuntime } from '../../../../game-3d/runtime'
import type { Game3dHostApi, Game3dScene } from '../../../../game-3d/runtimeContract'
import type { Game3dEventTarget } from '../../game3dRuntimeBridge'
import { createModelGate } from './gltfGate'
import { GAME_3D_SOLO_FACTORY } from './project'

type Listener = (event: Record<string, unknown>) => void

/** A cena do motor, com os campos internos que os testes leem. */
export interface RuntimeScene extends Game3dScene {
  readonly scene: RealThree.Scene
  readonly camera: RealThree.Camera
  readonly renderer: FakeRenderer
  readonly _objects: RealThree.Object3D[]
  readonly _pickSet?: RealThree.Object3D[]
  readonly _models?: RealThree.Object3D[]
  readonly _disposed: boolean
}

/** A API do runtime vista pelos testes: a de quem hospeda e o que o projeto usa. */
export interface Game3dTestApi extends Game3dHostApi {
  currentScene(): RuntimeScene | null
  runProject(factory: () => void): void
  keyDown(code: string): boolean
  hudText(corner: string, value: string): void
  createScene(canvasId: string): RuntimeScene
  createFullscreenScene(background?: string): RuntimeScene
  dispose(scene: Game3dScene): void
  animate(scene: Game3dScene, callback: (dt: number) => void): void
  createBox(scene: Game3dScene, options?: { size?: number; color?: string }): RealThree.Mesh | null
  pickAtMouse(scene: Game3dScene): RealThree.Object3D | null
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
  run(): void | Promise<void>
  /** A cena vigente do runtime (`currentScene`). */
  scene(): RuntimeScene | null
  /** Um quadro do navegador em todas as cenas vivas desta janela. */
  frame(): void
  key(code: string, type: 'keydown' | 'keyup', repeat?: boolean): void
  fire(type: string, event?: Record<string, unknown>): void
  listenerCount(): number
  /** Segura os modelos GLB desta janela que começarem a carregar (padrão: soltos). */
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

/** Espera microtarefas e temporizadores curtos (o encaixe do GLB e os avisos saem em promessas). */
export async function settle(rounds = 6) {
  for (let index = 0; index < rounds; index++) await new Promise((done) => setTimeout(done, 0))
}

export interface Game3dWindowOptions {
  /** Modelos .glb do projeto (válidos), com o nó marcado com esta janela para o portão. */
  readonly glb?: readonly string[]
  /** Outros modelos, como chegam (por exemplo um arquivo que não abre). */
  readonly assets3d?: Readonly<Record<string, { kind: 'model3d'; dataUrl: string }>>
  readonly images?: Readonly<Record<string, string>>
  /** Outra cópia do runtime individual (a do projeto Pro, no alvo `pro` do harness). */
  readonly runtime?: string
}

export function createGame3dWindow(options: Game3dWindowOptions = {}): Game3dWindow {
  const listeners = new Map<string, Listener[]>()
  const renderers: FakeRenderer[] = []
  const warnings: string[] = []
  const models = createModelGate(options.glb ?? [])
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

  class Renderer extends FakeRenderer {
    constructor(rendererOptions: { canvas?: unknown } = {}) {
      super(rendererOptions)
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
    __SZGAME_ASSETS: options.images ?? {},
    __SZGAME_ASSETS_3D: { ...models.assets, ...(options.assets3d ?? {}) },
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
  // O mesmo harness dos testes do motor: o `three` (com o renderer falso) entra como parâmetro no
  // lugar da linha de import do módulo; o resto do runtime roda como é.
  const source = (options.runtime ?? gameThreeDRuntime).replace(
    /^import \* as THREE from 'three';\s*/,
    '',
  )
  new Function('THREE', 'window', 'document', 'console', source)(
    { ...RealThree, WebGLRenderer: Renderer },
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
    run() {
      api.runProject(soloFactory)
    },
    scene: () => api.currentScene(),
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
      models.gate.hold()
    },
    async releaseModels() {
      await settle(12)
      models.gate.release()
      await settle(12)
    },
    heldModels: () => models.gate.held(),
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
