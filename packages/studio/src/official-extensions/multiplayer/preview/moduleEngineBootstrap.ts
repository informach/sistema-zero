/**
 * Início oficial da partida de um motor em módulo (Etapa 3: Jogo 3D e Jogo 3D Avançado).
 * Empacotado num script clássico que roda antes de todo script da criança, como os do Jogo 2D e do
 * 2D Avançado.
 *
 * Diferença de carregamento: o motor é um módulo (importa o `three`), que o navegador roda depois
 * de ler a página e antes do script da criança (deferido, na ordem do documento). Por isso o motor
 * entrega a porta nativa pelo registrador no fim do próprio módulo, e é essa entrega que fecha a
 * abertura: o registrador some ali, antes do código da criança. Se o motor não entregar até o
 * `DOMContentLoaded`, a execução acaba com o erro.
 */
import {
  MULTIPLAYER_LIMITS_V1,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import {
  type BridgeContext,
  captureBridgeContext,
  observeBridgePromise,
} from '@sistemazero/multiplayer-client/bridge'
import type { EngineTouchSource } from '../adapters/engineTouchInput'
import type { NativeReplicaSession } from '../adapters/nativeReplicaSession'
import { receiveMultiplayerFrame } from '../bridge/window'
import { type SimulatorControls, simulatorControls } from '../simulator/rulesControls'
import { createEngineTouchControls } from './engineTouchControls'
import type { Game2dMultiplayerPreludeData } from './game2dBootstrap'

/** Os mesmos dados preparados dos outros motores; os controles saem das regras validadas aqui. */
export type ModuleEngineMultiplayerPreludeData = Game2dMultiplayerPreludeData

export interface ModuleEngineKeyboardLike {
  readonly code?: unknown
  readonly repeat?: unknown
}
export interface ModuleEngineEventTarget extends EngineTouchSource {
  addEventListener(type: string, listener: (event: ModuleEngineKeyboardLike) => void): void
  removeEventListener(type: string, listener: (event: ModuleEngineKeyboardLike) => void): void
}

/** A aparência das réplicas que o início monta: só cores e a câmera do próprio herói. */
export interface ModuleEngineReplicaAppearance {
  readonly color: string
  readonly ownColor?: string
  readonly followCamera?: boolean
}

/** O que o início entrega à sessão do motor. */
export interface ModuleEngineSessionInput<Native> {
  readonly connection: ReturnType<typeof receiveMultiplayerFrame>
  readonly context: BridgeContext
  readonly rules: RulesArtifact
  readonly declarationRules: RulesArtifact
  readonly initial: Game2dMultiplayerPreludeData['initial']
  readonly signal: AbortSignal
  readonly onError: (error: unknown) => void
  readonly native: Native
  /** Os métodos oficiais de quem hospeda, presos antes do código da criança. */
  readonly api: unknown
  readonly events: ModuleEngineEventTarget
  readonly appearance: readonly ModuleEngineReplicaAppearance[]
  readonly controls: SimulatorControls
  readonly hud: (text: string) => void
  /** Liga a superfície de toque só com o personagem da vaga sob controle (MP-36 a MP-38). */
  readonly onControlsActive: (active: boolean) => void
}

/** A linha de cada motor em módulo. */
export interface ModuleEngineBootstrapSpec<Native> {
  /** O nome do registrador que o motor procura (`registerGame3d`, `registerGameKit3D`). */
  readonly registration: string
  /** O global que o motor publica (`SZGame3D`, `SZGameKit3D`). */
  readonly globalName: string
  /** As chaves de quem hospeda, presas do global antes do código da criança. */
  readonly hostApiKeys: readonly string[]
  /**
   * `engineData`: os dados do motor preparados pela execução, fora das regras (o mapa publicado do
   * Mundo 3D); `undefined` nos motores que não usam.
   */
  prepare(input: ModuleEngineSessionInput<Native>, engineData: unknown): NativeReplicaSession
}

const apply = Reflect.apply
const bind = Function.prototype.bind
const own = Object.getOwnPropertyDescriptor
const hasOwn = Object.hasOwn
const define = Object.defineProperty
const remove = Reflect.deleteProperty
const freeze = Object.freeze
const BOOTSTRAP = '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP'
const HUD_STYLE =
  'position:fixed;top:8px;right:8px;z-index:2147483647;pointer-events:none;' +
  'padding:4px 10px;border-radius:999px;background:rgba(15,23,42,.78);color:#fff;' +
  'font:600 14px/1.4 system-ui,sans-serif'

/** Os métodos oficiais de quem hospeda, presos antes de o código da criança poder trocá-los. */
function captureApi(raw: unknown, keys: readonly string[]): unknown {
  if (!raw || typeof raw !== 'object') throw new Error('O motor do jogo ainda não está pronto.')
  const api = Object.create(null) as Record<string, unknown>
  for (const key of keys) {
    const descriptor = own(raw, key)
    if (!descriptor || !hasOwn(descriptor, 'value') || typeof descriptor.value !== 'function')
      throw new Error('O motor do jogo não corresponde à execução preparada.')
    api[key] = apply(bind, descriptor.value, [raw])
  }
  return freeze(api)
}

/** Devolve só o descarte; a abertura fecha quando o motor entrega a porta. */
export function installModuleEngineBootstrap<Native>(
  spec: ModuleEngineBootstrapSpec<Native>,
  data: ModuleEngineMultiplayerPreludeData,
  scope: Window = window,
) {
  const checked = validateRules(data.rules)
  const declarations = validateRules(data.declarationRules)
  if (
    scope !== window ||
    !checked.ok ||
    !declarations.ok ||
    checked.value.dimension !== '3d' ||
    !Array.isArray(data.appearance) ||
    data.appearance.length !== checked.value.entities.length ||
    own(scope, BOOTSTRAP) ||
    own(scope, 'mp') ||
    own(scope, 'SZMultiplayer')
  )
    throw new Error('A partida precisa ser preparada novamente antes de abrir o jogo.')
  const appearance: ModuleEngineReplicaAppearance[] = []
  for (const entry of data.appearance) {
    if (
      typeof entry.color !== 'string' ||
      (entry.ownColor !== undefined && typeof entry.ownColor !== 'string')
    )
      throw new Error('Confira a aparência dos personagens da partida.')
    // O herói do próprio jogador (a definição que tem cor própria) é o que a câmera acompanha
    // enquanto a criança não liga um personagem dela.
    appearance.push(
      entry.ownColor === undefined
        ? { color: entry.color }
        : { color: entry.color, ownColor: entry.ownColor, followCamera: true },
    )
  }
  const context = captureBridgeContext(data.context)
  const rules = checked.value
  const controls = simulatorControls(rules)
  const document = scope.document
  const controller = new AbortController()
  const logError = console.error.bind(console)
  const addWindow = scope.addEventListener.bind(scope),
    removeWindow = scope.removeEventListener.bind(scope)
  const addDocument = document.addEventListener.bind(document),
    removeDocument = document.removeEventListener.bind(document)
  const startInterval = scope.setInterval.bind(scope),
    stopInterval = scope.clearInterval.bind(scope)
  const createElement = document.createElement.bind(document)
  const bodyOf = own(Document.prototype, 'body')?.get
  const appendChild = Node.prototype.appendChild
  const removeChild = Node.prototype.removeChild
  const parentOf = own(Node.prototype, 'parentNode')?.get
  const setText = own(Node.prototype, 'textContent')?.set
  const setAttribute = Element.prototype.setAttribute
  const codeGetter = own(KeyboardEvent.prototype, 'code')?.get
  const repeatGetter = own(KeyboardEvent.prototype, 'repeat')?.get
  if (!codeGetter || !repeatGetter || !bodyOf || !parentOf || !setText)
    throw new Error('Este navegador ainda não oferece os controles da partida.')
  const listeners: {
    type: string
    listener: (event: ModuleEngineKeyboardLike) => void
    wrapped: EventListener
  }[] = []
  const splice = Array.prototype.splice
  // O toque de quem hospeda (MP-36 a MP-38): só intenções limitadas, nunca teclado sintético.
  const touchControls = createEngineTouchControls(scope)
  const events: ModuleEngineEventTarget = {
    subscribeControls: touchControls.subscribeControls,
    addEventListener(type, listener) {
      const wrapped: EventListener = (event) => {
        let code: unknown, repeat: unknown
        if (type === 'keydown' || type === 'keyup') {
          code = apply(codeGetter, event, [])
          repeat = apply(repeatGetter, event, [])
        }
        listener({ code, repeat })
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
  /** O placar da partida numa camada de texto de quem hospeda, fora do HUD da criança. */
  let hudElement: HTMLElement | null = null
  function hud(text: string) {
    if (!hudElement) {
      if (!text) return
      const body = apply(bodyOf as () => HTMLElement | null, document, [])
      if (!body) return
      const element = createElement('div')
      apply(setAttribute, element, ['role', 'status'])
      apply(setAttribute, element, ['aria-live', 'polite'])
      apply(setAttribute, element, ['data-multiplayer-hud', ''])
      apply(setAttribute, element, ['style', HUD_STYLE])
      apply(appendChild, body, [element])
      hudElement = element
    }
    apply(setText as (value: string) => void, hudElement, [text])
  }
  function removeHud() {
    const element = hudElement
    hudElement = null
    if (!element) return
    const parent = apply(parentOf as () => Node | null, element, [])
    if (parent) apply(removeChild, parent, [element])
  }
  let owner: NativeReplicaSession | null = null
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
      try {
        touchControls.dispose()
      } finally {
        removeHud()
      }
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
    // O módulo do motor roda antes deste aviso: sem a entrega, ele falhou ao carregar.
    if (!finalized) {
      fail(new Error('O motor do jogo não entregou a apresentação da partida.'))
      return
    }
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
  define(registration, spec.registration, {
    value(native: Native) {
      if (ended || owner || finalized) throw new Error('O motor desta execução já foi entregue.')
      // O registrador some antes do código da criança, que roda depois deste módulo.
      if (!remove(scope, BOOTSTRAP)) {
        fail(new Error('A apresentação do jogo não terminou de abrir.'))
        throw new Error('A apresentação do jogo não terminou de abrir.')
      }
      const exported = own(scope, spec.globalName)
      if (!exported || !hasOwn(exported, 'value')) {
        fail(new Error('O motor desta execução não foi entregue.'))
        throw new Error('O motor desta execução não foi entregue.')
      }
      try {
        owner = spec.prepare(
          {
            connection: waiting,
            context,
            rules,
            declarationRules: declarations.value,
            initial: data.initial,
            signal: controller.signal,
            onError: fail,
            native,
            api: captureApi(exported.value, spec.hostApiKeys),
            events,
            appearance,
            controls,
            hud,
            onControlsActive: touchControls.setEnabled,
          },
          data.engineData,
        )
        define(scope, 'mp', { value: owner.api, writable: false, configurable: false })
        define(scope, 'SZMultiplayer', {
          value: freeze({ attachRun: (run: unknown) => run }),
          writable: false,
          configurable: false,
        })
      } catch (error) {
        fail(error)
        throw error
      }
      finalized = true
      void observeBridgePromise(
        owner.ready,
        () => {
          ready = true
          start()
        },
        fail,
      )
      start()
    },
  })
  define(scope, BOOTSTRAP, { value: freeze(registration), configurable: true, writable: false })
  return freeze({ dispose })
}
