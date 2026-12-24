/**
 * Uma janela por jogador com o runtime REAL do Jogo 2D (`gameTwoDRuntime`), sem navegador.
 *
 * Segue o molde de `game-2d/__tests__/examplePlaythroughHarness.ts`: o runtime roda via
 * `new Function` com `window`/`document` próprios, quadros manuais e um `ctx` que só conta
 * chamadas (pixel é conferido no Chromium). Cada vaga tem a sua janela, então quatro runtimes
 * independentes convivem no mesmo processo.
 *
 * O projeto roda só a parte de jogo individual: o `mp.*` do runtime fecha de propósito até a
 * ponte e o SDK das MP-21/22.
 */

import { gameTwoDMultiplayerRuntime } from '../../src/official-extensions/game-2d/multiplayerRuntime'
import { gameTwoDRuntime } from '../../src/official-extensions/game-2d/runtime'
import type {
  GameTwoDContext,
  GameTwoDNativePresentation,
  GameTwoDRuntimeApi,
  GameTwoDSprite,
} from '../../src/official-extensions/game-2d/runtimeContract'
import type { Game2dEventTarget } from '../../src/official-extensions/multiplayer/adapters/game2dRuntimeBridge'

type Listener = (event: Record<string, unknown>) => void

export interface Game2dWindow {
  readonly api: GameTwoDRuntimeApi
  readonly native: GameTwoDNativePresentation | null
  /** A janela deste jogador, no formato que a ponte escuta. */
  readonly events: Game2dEventTarget
  readonly context: GameTwoDContext
  readonly errors: readonly string[]
  /** Quantos listeners a janela tem agora (todos os tipos). */
  listenerCount(): number
  /** Roda um quadro: cada `requestAnimationFrame` pendente uma vez (passo fixo de 1/60 s). */
  frame(): void
  key(key: string, type: 'keydown' | 'keyup'): void
  fire(type: string, event?: Record<string, unknown>): void
  /** O que o próprio jogo guardou em `window` (ex.: o sprite do cenário). */
  global(name: string): unknown
  /** Chamadas de desenho no `ctx` desde a última leitura. */
  takeDrawCalls(): number
}

/**
 * `runtime`: outra cópia do runtime individual (o alvo `pro` do harness roda a cópia que a
 * conversão escreveu no projeto Pro). Não combina com a variante Multiplayer.
 */
export function createGame2dWindow(
  gameScript: string,
  multiplayer = false,
  runtime?: string,
): Game2dWindow {
  if (multiplayer && runtime !== undefined)
    throw new Error('A janela Multiplayer roda só a variante com a porta nativa.')
  const listeners = new Map<string, Listener[]>()
  const frames = new Map<number, (timestamp?: number) => void>()
  const errors: string[] = []
  let nextFrameId = 1
  let time = 0
  let drawCalls = 0
  let canvas: Record<string, unknown> | null = null

  const contextTarget: Record<string, unknown> = {
    canvas: null,
    globalAlpha: 1,
    measureText: (text: string) => ({ width: text.length * 8 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  const context = new Proxy(contextTarget, {
    get(target, property) {
      const name = String(property)
      if (name in target) return target[name]
      return () => {
        drawCalls++
        return undefined
      }
    },
    set(target, property, value) {
      target[String(property)] = value
      return true
    },
  })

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

  const element = (tag: string) => {
    const attributes = new Map<string, string>()
    return {
      tagName: tag.toUpperCase(),
      id: '',
      style: {},
      textContent: '',
      children: [] as unknown[],
      appendChild() {},
      remove() {},
      addEventListener() {},
      removeEventListener() {},
      setAttribute(name: string, value: string) {
        attributes.set(name, value)
      },
      getAttribute(name: string) {
        return attributes.get(name) ?? null
      },
    }
  }
  const nodesById = new Map<string, Record<string, unknown>>()
  const documentObject = {
    hidden: false,
    title: 'Partida da família',
    addEventListener: add,
    removeEventListener: remove,
    documentElement: { style: {} },
    getElementById(id: string) {
      return nodesById.get(id) ?? null
    },
    head: { appendChild() {} },
    body: {
      style: {},
      appendChild(node: Record<string, unknown>) {
        if (typeof node.id === 'string' && node.id) nodesById.set(node.id, node)
        if (node.tagName === 'CANVAS') canvas = node
      },
    },
    querySelector(selector: string) {
      return selector === 'canvas' ? canvas : null
    },
    createElement(tag: string) {
      if (tag !== 'canvas') return element(tag)
      const attributes = new Map<string, string>()
      const created: Record<string, unknown> = {
        tagName: 'CANVAS',
        width: 480,
        height: 360,
        style: {},
        id: '',
        tabIndex: -1,
        hasAttribute: (name: string) => attributes.has(name),
        setAttribute(name: string, value: string) {
          attributes.set(name, value)
        },
        getAttribute(name: string) {
          return attributes.get(name) ?? null
        },
        addEventListener() {},
        removeEventListener() {},
        focus() {},
        remove() {
          if (canvas === created) canvas = null
        },
        getContext: () => context,
        getBoundingClientRect() {
          return { left: 0, top: 0, width: created.width, height: created.height }
        },
      }
      contextTarget.canvas = created
      canvas = created
      nodesById.set('tela', created)
      return created
    },
  }

  class FakeImage {
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    naturalWidth = 32
    width = 32
    set src(_value: string) {
      this.onload?.()
    }
    addEventListener(name: string, listener: () => void) {
      if (name === 'load') listener()
    }
  }

  const windowObject: Record<string, unknown> = {
    document: documentObject,
    devicePixelRatio: 1,
    innerWidth: 480,
    innerHeight: 360,
    performance: { now: () => time },
    location: { reload() {} },
    CSS: { supports: () => true },
    Image: FakeImage,
    __SZGAME_ASSETS: {},
    console: {
      log() {},
      warn(message: unknown) {
        errors.push(`aviso: ${String(message)}`)
      },
      error(message: unknown) {
        errors.push(String(message))
      },
    },
    addEventListener: add,
    removeEventListener: remove,
    SZGame2D: undefined,
  }
  const requestAnimationFrame = (callback: (timestamp?: number) => void) => {
    const id = nextFrameId++
    frames.set(id, callback)
    return id
  }
  const cancelAnimationFrame = (id: number) => frames.delete(id)
  const setTimeoutFake = () => 0
  const clearTimeoutFake = () => {}
  let native: GameTwoDNativePresentation | null = null
  if (multiplayer)
    Object.defineProperty(windowObject, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP', {
      configurable: true,
      value: Object.freeze({
        registerGame2d(presentation: GameTwoDNativePresentation) {
          native = presentation
        },
      }),
    })

  new Function(
    'window',
    'document',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'setTimeout',
    'clearTimeout',
    `with (window) { ${multiplayer ? gameTwoDMultiplayerRuntime : (runtime ?? gameTwoDRuntime)}\n${gameScript}\n }`,
  )(
    windowObject,
    documentObject,
    requestAnimationFrame,
    cancelAnimationFrame,
    setTimeoutFake,
    clearTimeoutFake,
  )

  return {
    api: windowObject.SZGame2D as GameTwoDRuntimeApi,
    native,
    // O runtime e a ponte guardam o mesmo mapa de listeners da janela.
    events: { addEventListener: add, removeEventListener: remove },
    context: context as unknown as GameTwoDContext,
    errors,
    listenerCount() {
      let total = 0
      for (const group of listeners.values()) total += group.length
      return total
    },
    frame() {
      // Um quadro do navegador: roda uma vez cada requestAnimationFrame pendente.
      time += 1000 / 60
      const pending = [...frames.entries()]
      for (const [id] of pending) frames.delete(id)
      for (const [, callback] of pending) callback()
    },
    key(key, type) {
      for (const listener of [...(listeners.get(type) ?? [])]) listener({ key, repeat: false })
    },
    fire(type, event = {}) {
      for (const listener of [...(listeners.get(type) ?? [])]) listener(event)
    },
    global(name) {
      return windowObject[name]
    },
    takeDrawCalls() {
      const calls = drawCalls
      drawCalls = 0
      return calls
    },
  }
}

/**
 * A parte individual do projeto da família: palco, um sprite de cenário que é só deste jogador e
 * um loop que limpa e desenha. Fica igual com ou sem Multiplayer.
 */
export const FAMILY_GAME_SCRIPT = `
SZGame2D.setupStage(480, 360, '#11172a');
var ctx = document.getElementById('tela').getContext('2d');
window.ctx = ctx;
SZGame2D.onStart(function () {
  window.cenario = SZGame2D.createSprite({ x: 16, y: 320, w: 64, h: 24, color: '#7c3aed' });
  SZGame2D.gameLoop(function () {
    SZGame2D.clear();
    SZGame2D.drawSprite(ctx, window.cenario);
  }, 'jogo');
}, 'cenario');
`

/** Observa o que a ponte faz no runtime: sprites que ela criou, os vivos e os destruídos. */
export interface RuntimeObservation {
  /** A API real embrulhada: é ela que a ponte recebe. */
  readonly api: GameTwoDRuntimeApi
  /** Sprites comuns vivos criados pela ponte (as réplicas). */
  liveReplicas(): GameTwoDSprite[]
  /** Todos os sprites vivos criados pela ponte (réplicas e textos). */
  liveSprites(): GameTwoDSprite[]
  /** O último sprite comum criado. */
  lastReplica(): GameTwoDSprite | null
  /** A ponte destruiu este sprite? (Um sprite do jogo individual nunca pode aparecer aqui.) */
  destroyed(sprite: unknown): boolean
}

export function observeRuntime(api: GameTwoDRuntimeApi): RuntimeObservation {
  const replicas = new Set<GameTwoDSprite>()
  const texts = new Set<GameTwoDSprite>()
  const destroyed = new WeakSet<object>()
  let last: GameTwoDSprite | null = null
  const wrapped = Object.create(api) as GameTwoDRuntimeApi
  Object.assign(wrapped, {
    createSprite: (options?: Parameters<GameTwoDRuntimeApi['createSprite']>[0]) => {
      const sprite = api.createSprite(options)
      replicas.add(sprite)
      last = sprite
      return sprite
    },
    createTextSprite: (text: unknown, x: number, y: number) => {
      const sprite = api.createTextSprite(text, x, y)
      texts.add(sprite)
      return sprite
    },
    destroySprite: (sprite: GameTwoDSprite) => {
      replicas.delete(sprite)
      texts.delete(sprite)
      destroyed.add(sprite)
      api.destroySprite(sprite)
    },
  })
  return {
    api: wrapped,
    liveReplicas: () => [...replicas],
    liveSprites: () => [...replicas, ...texts],
    lastReplica: () => last,
    destroyed: (sprite) => typeof sprite === 'object' && sprite !== null && destroyed.has(sprite),
  }
}
