/** Official child bootstrap. Bundled before the engine and every authored script. */
import { MULTIPLAYER_LIMITS_V1, validateRules } from '@sistemazero/core/multiplayer'
import { captureBridgeContext, observeBridgePromise } from '@sistemazero/multiplayer-client/bridge'
import type { GameTwoDNativePresentation } from '../../game-2d/runtimeContract'
import { GAME_2D_PRESENTATION } from '../adapters/game2d'
import { prepareGame2dAuthoringSession } from '../adapters/game2dAuthoringSession'
import type {
  Game2dBridgeApi,
  Game2dEventTarget,
  Game2dReplicaAppearance,
  KeyboardLike,
} from '../adapters/game2dRuntimeBridge'
import { receiveMultiplayerFrame } from '../bridge/window'
import { createGame2dTouchControls } from './game2dTouchControls'

export interface Game2dMultiplayerPreludeData {
  readonly parentOrigin: string
  readonly context: unknown
  readonly rules: unknown
  readonly declarationRules: unknown
  readonly initial: unknown
  readonly appearance: readonly Game2dReplicaAppearance[]
  /** Explicit execution-owned layout; the bootstrap never guesses the first action. */
  readonly controls: Pick<
    import('../simulator/rulesControls').SimulatorControls,
    'movement' | 'buttons'
  >
  /**
   * Dados do motor preparados pela execução, fora das regras (o mapa publicado do Mundo 3D, que a
   * ponte confere contra o hash das regras e contra a foto do próprio mundo). Os outros motores
   * não usam.
   */
  readonly engineData?: unknown
}

const apply = Reflect.apply
const bind = Function.prototype.bind
const own = Object.getOwnPropertyDescriptor
const hasOwn = Object.hasOwn
const define = Object.defineProperty
const remove = Reflect.deleteProperty
const freeze = Object.freeze
const BOOTSTRAP = '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP'

function captureApi(raw: unknown): Game2dBridgeApi {
  if (!raw || typeof raw !== 'object') throw new Error('O motor do jogo ainda não está pronto.')
  const method = <K extends keyof Game2dBridgeApi>(key: K): Game2dBridgeApi[K] => {
    const descriptor = own(raw, key)
    if (!descriptor || !hasOwn(descriptor, 'value') || typeof descriptor.value !== 'function')
      throw new Error('O motor do jogo não corresponde à execução preparada.')
    return apply(bind, descriptor.value, [raw])
  }
  return {
    createSprite: method('createSprite'),
    destroySprite: method('destroySprite'),
    setPosition: method('setPosition'),
    setOpacity: method('setOpacity'),
    drawSprite: method('drawSprite'),
    gameLoop: method('gameLoop'),
    restart: method('restart'),
    stageWidth: method('stageWidth'),
    stageHeight: method('stageHeight'),
    blink: method('blink'),
    createTextSprite: method('createTextSprite'),
    setSpriteText: method('setSpriteText'),
    setTextStyle: method('setTextStyle'),
  }
}

/** Returns owner-only finalization; the generated classic wrapper never publishes this record. */
export function installGame2dMultiplayerBootstrap(
  data: Game2dMultiplayerPreludeData,
  scope: Window = window,
) {
  const checked = validateRules(data.rules)
  const declarations = validateRules(data.declarationRules)
  if (
    scope !== window ||
    !checked.ok ||
    !declarations.ok ||
    checked.value.dimension !== '2d' ||
    !Array.isArray(data.appearance) ||
    !data.controls ||
    !Array.isArray(data.controls.buttons) ||
    data.appearance.length !== checked.value.entities.length ||
    own(scope, BOOTSTRAP) ||
    own(scope, 'mp') ||
    own(scope, 'SZMultiplayer')
  )
    throw new Error('A partida precisa ser preparada novamente antes de abrir o jogo.')
  for (const appearance of data.appearance) {
    if (
      !Number.isFinite(appearance.w) ||
      !Number.isFinite(appearance.h) ||
      appearance.w <= 0 ||
      appearance.h <= 0 ||
      typeof appearance.color !== 'string'
    )
      throw new Error('Confira a aparência dos personagens da partida.')
  }
  const context = captureBridgeContext(data.context)
  const rules = checked.value
  const movement = data.controls.movement
  if (movement) {
    const action = rules.actions.find(
      (action) => action.id === movement.action && action.trigger === 'input',
    )
    if (
      !action ||
      action.arguments.length < 2 ||
      movement.axes !== 2 ||
      movement.arity !== action.arguments.length ||
      action.arguments.some((argument, index) =>
        index < 2
          ? argument.valueType.kind !== 'number' ||
            argument.valueType.minimum !== -1 ||
            argument.valueType.maximum !== 1
          : argument.valueType.kind !== 'boolean',
      )
    )
      throw new Error('Confira os controles preparados para esta partida.')
  }
  if (
    data.controls.buttons.length > 2 ||
    new Set(data.controls.buttons).size !== data.controls.buttons.length ||
    data.controls.buttons.some(
      (id) =>
        !rules.actions.some(
          (action) =>
            action.id === id && action.trigger === 'input' && action.arguments.length === 0,
        ),
    )
  )
    throw new Error('Confira os botões preparados para esta partida.')
  const document = scope.document
  const touchControls = createGame2dTouchControls(scope, data.controls)
  const controller = new AbortController()
  const logError = console.error.bind(console)
  const addWindow = scope.addEventListener.bind(scope),
    removeWindow = scope.removeEventListener.bind(scope)
  const addDocument = document.addEventListener.bind(document),
    removeDocument = document.removeEventListener.bind(document)
  const startInterval = scope.setInterval.bind(scope),
    stopInterval = scope.clearInterval.bind(scope)
  const canvasById = document.getElementById.bind(document)
  const canvasContext: (
    this: HTMLCanvasElement,
    contextId: '2d',
  ) => CanvasRenderingContext2D | null = HTMLCanvasElement.prototype.getContext
  const keyGetter = own(KeyboardEvent.prototype, 'key')?.get
  const repeatGetter = own(KeyboardEvent.prototype, 'repeat')?.get
  if (!keyGetter || !repeatGetter)
    throw new Error('Este navegador ainda não oferece os controles da partida.')
  const listeners: {
    type: string
    listener: (event: KeyboardLike) => void
    wrapped: EventListener
  }[] = []
  const splice = Array.prototype.splice
  const events: Game2dEventTarget = {
    subscribeControls: touchControls.subscribeControls,
    addEventListener(type, listener) {
      const wrapped: EventListener = (event) => {
        let key: unknown, repeat: unknown
        if (type === 'keydown' || type === 'keyup') {
          key = apply(keyGetter, event, [])
          repeat = apply(repeatGetter, event, [])
        }
        listener({ key, repeat })
      }
      listeners[listeners.length] = { type, listener, wrapped }
      if (type === 'visibilitychange') addDocument(type, wrapped)
      else addWindow(type, wrapped)
    },
    removeEventListener(type, listener) {
      for (let i = 0; i < listeners.length; i++) {
        const item = listeners[i]
        if (!item || item.type !== type || item.listener !== listener) continue
        if (type === 'visibilitychange') removeDocument(type, item.wrapped)
        else removeWindow(type, item.wrapped)
        apply(splice, listeners, [i, 1])
        return
      }
    },
  }
  let owner: ReturnType<typeof prepareGame2dAuthoringSession> | null = null
  let finalized = false,
    documentReady = document.readyState !== 'loading',
    ready = false,
    ended = false
  let timer: number | null = null,
    tick = 0
  function dispose() {
    if (ended) return
    ended = true
    remove(scope, BOOTSTRAP)
    removeWindow('pagehide', dispose)
    removeDocument('DOMContentLoaded', loaded)
    if (timer !== null) stopInterval(timer)
    timer = null
    controller.abort()
    try {
      owner?.dispose()
    } finally {
      touchControls.dispose()
    }
  }
  function fail(error: unknown) {
    try {
      logError('[multiplayer] não foi possível continuar esta execução', error)
    } finally {
      dispose()
    }
  }
  function start() {
    if (ended || !finalized || !documentReady || !ready || timer !== null || !owner) return
    try {
      owner.start()
      timer = startInterval(() => {
        if (ended || !owner) return
        try {
          owner.flushInput(++tick)
        } catch (error) {
          fail(error)
        }
      }, 1000 / MULTIPLAYER_LIMITS_V1.authoritativeHz)
    } catch (error) {
      fail(error)
    }
  }
  function loaded() {
    documentReady = true
    start()
  }
  const waiting = receiveMultiplayerFrame({
    scope,
    expectedParentOrigin: data.parentOrigin,
    context,
    rules,
    signal: controller.signal,
  })
  // Own a late arrival even when engine loading or finalization has already failed.
  void observeBridgePromise(
    waiting,
    (connection) => {
      if (ended) apply(connection.dispose, connection, [])
      void observeBridgePromise(connection.closed, dispose, fail)
    },
    fail,
  )
  addWindow('pagehide', dispose, { once: true })
  addDocument('DOMContentLoaded', loaded, { once: true })
  const registration = Object.create(null)
  define(registration, 'registerGame2d', {
    value(native: GameTwoDNativePresentation) {
      if (ended || owner || finalized) throw new Error('O motor desta execução já foi entregue.')
      const exported = own(scope, 'SZGame2D')
      if (!exported || !hasOwn(exported, 'value'))
        throw new Error('O motor desta execução não foi entregue.')
      owner = prepareGame2dAuthoringSession({
        connection: waiting,
        context,
        rules,
        declarationRules: declarations.value,
        initial: data.initial,
        signal: controller.signal,
        onError: fail,
        native,
        engine: {
          api: captureApi(exported.value),
          events,
          descriptor: GAME_2D_PRESENTATION,
          controls: data.controls,
          appearance: data.appearance,
          onControlsActive: touchControls.setEnabled,
          context() {
            const canvas = canvasById('tela')
            if (!canvas) return null
            return apply(canvasContext, canvas, ['2d'])
          },
        },
      })
      define(scope, 'mp', { value: owner.api, writable: false, configurable: false })
      define(scope, 'SZMultiplayer', {
        value: freeze({ attachRun: (run: unknown) => run }),
        writable: false,
        configurable: false,
      })
      void observeBridgePromise(
        owner.ready,
        () => {
          ready = true
          start()
        },
        fail,
      )
    },
  })
  define(scope, BOOTSTRAP, { value: freeze(registration), configurable: true, writable: false })
  return freeze({
    finish() {
      if (ended || finalized || !owner || !remove(scope, BOOTSTRAP)) {
        dispose()
        throw new Error('A apresentação do jogo não terminou de abrir.')
      }
      finalized = true
      start()
    },
    dispose,
  })
}
