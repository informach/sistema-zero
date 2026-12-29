/**
 * Início oficial da partida do Jogo 2D Avançado (Etapa 3). Empacotado antes do motor e de todo
 * script da criança, como o do Jogo 2D (`game2dBootstrap.ts`). O motor entrega a porta nativa
 * privada por `registerGameKit` no fim do seu próprio script; o registrador some antes do código
 * da criança.
 */
import { MULTIPLAYER_LIMITS_V1, validateRules } from '@sistemazero/core/multiplayer'
import { captureBridgeContext, observeBridgePromise } from '@sistemazero/multiplayer-client/bridge'
import type { GameKitNativePresentation } from '../../game-2d-advanced/runtimeContract'
import { prepareGame2dAdvancedAuthoringSession } from '../adapters/game2dAdvancedAuthoringSession'
import { GAME_2D_ADVANCED_PRESENTATION } from '../adapters/game2dAdvancedPhysics'
import {
  type AdvancedKeyboardLike,
  type Game2dAdvancedBridgeApi,
  type Game2dAdvancedEventTarget,
  game2dAdvancedControls,
} from '../adapters/game2dAdvancedRuntimeBridge'
import { receiveMultiplayerFrame } from '../bridge/window'
import type { Game2dMultiplayerPreludeData } from './game2dBootstrap'
import { createGame2dTouchControls } from './game2dTouchControls'

/** Os mesmos dados preparados do Jogo 2D; os controles saem das regras validadas aqui. */
export type GameKitMultiplayerPreludeData = Game2dMultiplayerPreludeData

const apply = Reflect.apply
const bind = Function.prototype.bind
const own = Object.getOwnPropertyDescriptor
const hasOwn = Object.hasOwn
const define = Object.defineProperty
const remove = Reflect.deleteProperty
const freeze = Object.freeze
const BOOTSTRAP = '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP'
const API_KEYS = [
  'createCharacter',
  'placeCharacter',
  'drawCharacter',
  'onDraw',
  'onDrawHud',
  'setOpacity',
  'setAngle',
  'drawText',
  'cameraShake',
  'cameraFollow',
  'restartGame',
  'width',
  'height',
] as const satisfies readonly (keyof Game2dAdvancedBridgeApi)[]

/** Os métodos oficiais, presos antes de qualquer script da criança poder trocá-los. */
function captureApi(raw: unknown): Game2dAdvancedBridgeApi {
  if (!raw || typeof raw !== 'object') throw new Error('O motor do jogo ainda não está pronto.')
  const api = Object.create(null) as Record<string, unknown>
  for (const key of API_KEYS) {
    const descriptor = own(raw, key)
    if (!descriptor || !hasOwn(descriptor, 'value') || typeof descriptor.value !== 'function')
      throw new Error('O motor do jogo não corresponde à execução preparada.')
    api[key] = apply(bind, descriptor.value, [raw])
  }
  return freeze(api) as unknown as Game2dAdvancedBridgeApi
}

/** Devolve a finalização só do dono; o documento clássico nunca publica este registro. */
export function installGameKitMultiplayerBootstrap(
  data: GameKitMultiplayerPreludeData,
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
  const controls = game2dAdvancedControls(rules)
  const document = scope.document
  const touchControls = createGame2dTouchControls(scope, controls)
  const controller = new AbortController()
  const logError = console.error.bind(console)
  const addWindow = scope.addEventListener.bind(scope),
    removeWindow = scope.removeEventListener.bind(scope)
  const addDocument = document.addEventListener.bind(document),
    removeDocument = document.removeEventListener.bind(document)
  const startInterval = scope.setInterval.bind(scope),
    stopInterval = scope.clearInterval.bind(scope)
  const keyGetter = own(KeyboardEvent.prototype, 'key')?.get
  const repeatGetter = own(KeyboardEvent.prototype, 'repeat')?.get
  if (!keyGetter || !repeatGetter)
    throw new Error('Este navegador ainda não oferece os controles da partida.')
  const listeners: {
    type: string
    listener: (event: AdvancedKeyboardLike) => void
    wrapped: EventListener
  }[] = []
  const splice = Array.prototype.splice
  const events: Game2dAdvancedEventTarget = {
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
  let owner: ReturnType<typeof prepareGame2dAdvancedAuthoringSession> | null = null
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
  // A chegada tardia continua sendo deste dono, mesmo depois de o motor falhar.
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
  define(registration, 'registerGameKit', {
    value(native: GameKitNativePresentation) {
      if (ended || owner || finalized) throw new Error('O motor desta execução já foi entregue.')
      const exported = own(scope, 'SZGameKit')
      if (!exported || !hasOwn(exported, 'value'))
        throw new Error('O motor desta execução não foi entregue.')
      owner = prepareGame2dAdvancedAuthoringSession({
        connection: waiting,
        context,
        rules,
        declarationRules: declarations.value,
        initial: data.initial,
        signal: controller.signal,
        onError: fail,
        native,
        onControlsActive: touchControls.setEnabled,
        engine: {
          api: captureApi(exported.value),
          events,
          descriptor: GAME_2D_ADVANCED_PRESENTATION,
          controls,
          appearance: data.appearance,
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
