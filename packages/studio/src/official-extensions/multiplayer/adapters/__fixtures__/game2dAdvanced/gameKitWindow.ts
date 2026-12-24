/**
 * Uma janela por jogador com o runtime REAL do Jogo 2D Avançado (`gameKitRuntime`), sem navegador.
 *
 * Segue o molde de `game-2d-advanced/__tests__/kitHarness.ts`: o runtime roda via `new Function`
 * com `window`, `document` e quadros próprios. Cada janela tem um documento HTML separado (o palco,
 * as telas e o canvas do motor ficam nele, não no documento global do teste) e um contexto 2D que
 * só conta chamadas: pixel é conferido no Chromium.
 *
 * O projeto roda só a parte individual: o `mp.*` do runtime fecha de propósito até a ponte e o SDK
 * das MP-21/22.
 */
import { gameKitRuntime } from '../../../../game-2d-advanced/runtime'
import type { GameKitEntity, GameKitRuntimeApi } from '../../../../game-2d-advanced/runtimeContract'
import type { Game2dAdvancedEventTarget } from '../../game2dAdvancedRuntimeBridge'
import { ADVANCED_SOLO_FACTORY } from './project'

type Listener = (event: Record<string, unknown>) => void

export interface GameKitWindow {
  readonly api: GameKitRuntimeApi
  readonly events: Game2dAdvancedEventTarget
  readonly errors: readonly string[]
  /** A fábrica da parte individual do projeto (o que o anfitrião entrega a `runProject`). */
  readonly soloFactory: () => void
  /** Roda o projeto como o anfitrião do Estúdio: `runProject(fábrica)` e `start()`. */
  run(wrap?: (factory: () => void) => () => void): Promise<void>
  listenerCount(): number
  /** Um quadro do navegador: cada `requestAnimationFrame` pendente uma vez. */
  frame(): void
  key(key: string, type: 'keydown' | 'keyup', repeat?: boolean): void
  fire(type: string, event?: Record<string, unknown>): void
  global(name: string): unknown
  /** Personagens desenhados no último quadro, na ordem. */
  drawnCharacters(): readonly GameKitEntity[]
  /** O último personagem criado (as réplicas da ponte nascem por `createCharacter`). */
  lastCreated(): GameKitEntity | null
  /** Quantos tremores de câmera o motor recebeu. */
  shakes(): number
  /** Textos desenhados pelo HUD no último quadro. */
  hudTexts(): readonly string[]
  /** Chamadas de desenho no contexto do palco desde a última leitura. */
  takeDrawCalls(): number
}

const contexts = new WeakMap<object, { calls: number }>()
let originalGetContext: PropertyDescriptor | undefined
let canvasPatched = false

/** Devolve o `getContext` original do happy-dom (chame no `afterAll` de quem usa a janela). */
export function restoreGameKitCanvas() {
  if (!canvasPatched) return
  const prototype = globalThis.HTMLCanvasElement?.prototype
  if (prototype && originalGetContext)
    Object.defineProperty(prototype, 'getContext', originalGetContext)
  canvasPatched = false
}

/**
 * O happy-dom devolve `null` em `getContext('2d')`. Instala UMA vez um contexto que conta as
 * chamadas por canvas (cada janela tem o seu canvas, então as contagens não se misturam).
 */
function patchCanvas() {
  if (canvasPatched) return
  canvasPatched = true
  const canvasClass = globalThis.HTMLCanvasElement
  if (!canvasClass) throw new Error('O teste precisa do DOM do happy-dom (test-setup.ts).')
  originalGetContext = Object.getOwnPropertyDescriptor(canvasClass.prototype, 'getContext')
  Object.defineProperty(canvasClass.prototype, 'getContext', {
    configurable: true,
    writable: true,
    value: function getContext(this: object) {
      let counter = contexts.get(this)
      if (!counter) {
        counter = { calls: 0 }
        contexts.set(this, counter)
      }
      const count = counter
      const target: Record<string, unknown> = {
        canvas: this,
        globalAlpha: 1,
        measureText: (text: string) => ({ width: String(text).length * 8 }),
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
        getImageData: () => ({ data: new Uint8ClampedArray(4) }),
      }
      return new Proxy(target, {
        get(object, property) {
          const name = String(property)
          if (name in object) return object[name]
          return () => {
            count.calls++
          }
        },
        set(object, property, value) {
          object[String(property)] = value
          return true
        },
      })
    },
  })
}

/** `runtime`: outra cópia do runtime individual (a do projeto Pro, no alvo `pro` do harness). */
export function createGameKitWindow(options: { readonly runtime?: string } = {}): GameKitWindow {
  patchCanvas()
  const listeners = new Map<string, Listener[]>()
  const frames = new Map<number, (timestamp?: number) => void>()
  const errors: string[] = []
  let nextFrameId = 1
  let time = 0
  const document = globalThis.document.implementation.createHTMLDocument('Jogo')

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
  const windowObject: Record<string, unknown> = {
    document,
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    performance: { now: () => time },
    console: {
      log() {},
      info() {},
      warn(message: unknown) {
        errors.push(`aviso: ${String(message)}`)
      },
      error(message: unknown) {
        errors.push(String(message))
      },
    },
    addEventListener: add,
    removeEventListener: remove,
    SZGameKit: undefined,
  }
  const requestAnimationFrame = (callback: (timestamp?: number) => void) => {
    const id = nextFrameId++
    frames.set(id, callback)
    return id
  }
  const cancelAnimationFrame = (id: number) => frames.delete(id)

  new Function(
    'window',
    'document',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    `with (window) { ${options.runtime ?? gameKitRuntime}\nwindow.__soloFactory = ${ADVANCED_SOLO_FACTORY};\n }`,
  )(windowObject, document, requestAnimationFrame, cancelAnimationFrame)

  const api = windowObject.SZGameKit as GameKitRuntimeApi | undefined
  if (!api) throw new Error('O runtime não montou window.SZGameKit.')
  const soloFactory = windowObject.__soloFactory as () => void

  const drawn: GameKitEntity[] = []
  let collecting: GameKitEntity[] | null = null
  let created: GameKitEntity | null = null
  const drawCharacter = api.drawCharacter
  const createCharacter = api.createCharacter
  // Só observa: quem cria e desenha continua sendo o runtime.
  api.drawCharacter = (character: GameKitEntity) => {
    collecting?.push(character)
    drawCharacter(character)
  }
  api.createCharacter = (options) => {
    created = createCharacter(options)
    return created
  }
  let texts: string[] = []
  let collectingTexts: string[] | null = null
  const drawText = api.drawText
  api.drawText = (value, x, y, size, color) => {
    collectingTexts?.push(String(value))
    drawText(value, x, y, size, color)
  }
  let shakes = 0
  const cameraShake = api.cameraShake
  api.cameraShake = (...args: unknown[]) => {
    shakes++
    return cameraShake(...args)
  }

  const canvas = () => document.querySelector('canvas')

  return {
    api,
    events: { addEventListener: add, removeEventListener: remove },
    errors,
    soloFactory,
    async run(wrap) {
      api.runProject(wrap ? wrap(soloFactory) : soloFactory)
      api.start()
      // As imagens do `start()` resolvem em microtarefas; depois vem o primeiro quadro.
      await new Promise((done) => setTimeout(done, 0))
      api.restartGame()
    },
    listenerCount() {
      let total = 0
      for (const group of listeners.values()) total += group.length
      return total
    },
    frame() {
      time += 1000 / 60
      const pending = [...frames.entries()]
      for (const [id] of pending) frames.delete(id)
      collecting = []
      collectingTexts = []
      for (const [, callback] of pending) callback(time)
      drawn.length = 0
      drawn.push(...collecting)
      collecting = null
      texts = collectingTexts
      collectingTexts = null
    },
    key(key, type, repeat = false) {
      for (const listener of [...(listeners.get(type) ?? [])]) listener({ key, repeat })
    },
    fire(type, event = {}) {
      for (const listener of [...(listeners.get(type) ?? [])]) listener(event)
    },
    global(name) {
      return windowObject[name]
    },
    drawnCharacters: () => drawn,
    lastCreated: () => created,
    shakes: () => shakes,
    hudTexts: () => texts,
    takeDrawCalls() {
      const element = canvas()
      const counter = element ? contexts.get(element) : undefined
      const calls = counter?.calls ?? 0
      if (counter) counter.calls = 0
      return calls
    },
  }
}
