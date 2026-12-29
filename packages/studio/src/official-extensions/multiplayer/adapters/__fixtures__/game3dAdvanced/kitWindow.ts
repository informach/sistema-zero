/**
 * Uma janela por jogador com o runtime REAL do Jogo 3D Avançado (`gameKit3DRuntime`), sem navegador.
 *
 * Segue a bancada dos testes do motor (`game-3d-advanced/__tests__/kitHarness.ts`): o runtime
 * composto roda via `new Function` com o `three` de verdade e um `WebGLRenderer` falso que só
 * guarda o laço e a câmera e conta os desenhos. Cada janela tem o próprio documento, a própria
 * janela (listeners contados), o próprio console e o próprio portão do leitor de GLB
 * (`../game3d/gltfGate.ts`), para soltar modelos em tempos diferentes em cada tela.
 *
 * A cena vigente, a pausa, o recomeço e o descarte são os do próprio runtime (`currentScene`,
 * `pause`, `restart`, `disposeAll`): a janela não guarda cena nem mexe no texto do runtime.
 *
 * O que esta janela prova: cena, objetos, transformações, recursos e entrada. Ela NÃO renderiza;
 * pixel é conferido no Chromium (`e2e/multiplayer-adapter-game3d-advanced.spec.ts`). Só para o Bun.
 */
import * as RealThree from 'three'
import { makeAnimatedGlb } from '../../../../__tests__/three3d/assetFixtures'
import { gameKit3DRuntime } from '../../../../game-3d-advanced/runtime'
import type { Game3dAdvancedHostApi } from '../../../../game-3d-advanced/runtimeContract'
import type { Game3dAdvancedEventTarget } from '../../game3dAdvancedRuntimeBridge'
import { createModelGate } from '../game3d/gltfGate'
import { GAME_3D_ADVANCED_SOLO_FACTORY } from './project'

type Listener = (event: Record<string, unknown>) => void

/** O que os testes usam do `window.SZGameKit3D`: o de quem hospeda e um pouco da criança. */
export interface Game3dAdvancedTestApi extends Game3dAdvancedHostApi {
  runProject(factory: () => void): void
  start(): void
  state(): string
  setState(name: string): void
  setEffects(options: { bloom?: boolean; vignette?: boolean }): void
  score(): number
  countAlive(mold: string): number
  forEachAlive(mold: string, fn: (entity: unknown) => void): void
  keyDown(key: string): boolean
  posOf(entity: unknown, axis: string): number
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
  readonly api: Game3dAdvancedTestApi
  readonly events: Game3dAdvancedEventTarget
  /** Avisos e erros do runtime desta janela. */
  readonly warnings: readonly string[]
  readonly renderer: () => FakeRenderer | null
  /** Roda o projeto como o código gerado: `runProject(receita)` e `start()`. */
  run(): void | Promise<void>
  /** Espera o carregamento (modelos) terminar e o laço ligar. */
  loaded(): Promise<void>
  /** Um quadro do navegador (60 Hz), se o laço estiver ligado. */
  frame(): void
  key(code: string, type: 'keydown' | 'keyup', repeat?: boolean): void
  fire(type: string, event?: Record<string, unknown>): void
  listenerCount(): number
  /** Segura os modelos GLB desta janela que começarem a carregar (padrão: soltos). */
  holdModels(): void
  /** Solta os segurados e os próximos e espera o encaixe. */
  releaseModels(): Promise<void>
  heldModels(): number
  /** A camada de texto do Multiplayer do anfitrião nesta janela (o `hud` da ponte). */
  readonly hud: (text: string) => void
  hostHud(): string
  /** Quantos tremores de câmera a ponte pediu. */
  shakes(): number
}

/** Espera microtarefas e temporizadores curtos (o encaixe do GLB e os avisos saem em promessas). */
export async function settle(rounds = 6) {
  for (let index = 0; index < rounds; index++) await new Promise((done) => setTimeout(done, 0))
}

export interface KitWindowOptions {
  /** Modelos .glb do projeto que passam pelo portão desta janela (sem animação). */
  readonly gated?: readonly string[]
  /** Começa com o portão fechado (os modelos chegam só no `releaseModels`). */
  readonly holdModels?: boolean
  /** Outros modelos, como chegam (por exemplo um arquivo que não abre). */
  readonly assets3d?: Readonly<Record<string, { kind: 'model3d'; dataUrl: string }>>
  /** Outra cópia do runtime individual (a do projeto Pro, no alvo `pro` do harness). */
  readonly runtime?: string
}

/** O modelo do herói, com a animação que a criança amarra ao estado "atingido". */
export const HERO_GLB = { kind: 'model3d' as const, dataUrl: makeAnimatedGlb('heroi', ['Acenar']) }

export function createKitWindow(options: KitWindowOptions = {}): KitWindow {
  const listeners = new Map<string, Listener[]>()
  const renderers: FakeRenderer[] = []
  const warnings: string[] = []
  const models = createModelGate(options.gated ?? ['moeda'])
  if (options.holdModels) models.gate.hold()
  let time = 1000
  let shakes = 0
  const document = globalThis.document.implementation.createHTMLDocument('Jogo 3D Avançado')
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
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, String(value)),
      removeItem: (key: string) => storage.delete(key),
    },
    SZGameKit3D: undefined,
    __SZGAME_ASSETS: {},
    __SZGAME_ASSETS_3D: { heroi: HERO_GLB, ...models.assets, ...(options.assets3d ?? {}) },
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
  const source = (options.runtime ?? gameKit3DRuntime).replace(
    /^import \* as THREE from 'three';\n/,
    '',
  )
  new Function('THREE', 'window', 'document', 'console', source)(
    { ...RealThree, WebGLRenderer: Renderer },
    windowObject,
    document,
    consoleObject,
  )
  const api = windowObject.SZGameKit3D as Game3dAdvancedTestApi | undefined
  if (!api) throw new Error('O runtime não montou window.SZGameKit3D.')
  // Só observa: quem treme a câmera continua sendo o runtime.
  const cameraShake = api.cameraShake
  api.cameraShake = (strength, seconds) => {
    shakes++
    cameraShake(strength, seconds)
  }
  const factory = new Function('window', `return (${GAME_3D_ADVANCED_SOLO_FACTORY})`)(
    windowObject,
  ) as () => void

  return {
    api,
    events: { addEventListener: add, removeEventListener: remove },
    warnings,
    renderer: () => renderers[0] ?? null,
    run() {
      api.runProject(factory)
      api.start()
    },
    async loaded() {
      for (let index = 0; index < 400 && !renderers[0]?.loop; index++) await settle(1)
      if (!renderers[0]?.loop) throw new Error(`O laço não ligou (estado: ${api.state()}).`)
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
  }
}
