/**
 * Ponte de apresentação comum aos motores de canvas Python (Pygame Zero, MP-40; pygame-ce, MP-41;
 * Raylib 2D, MP-42; Raylib 3D, MP-43).
 *
 * O motor é parâmetro (`createPythonCanvasRuntimeBridge(engineId, options)`): vai no descritor, no
 * handle e nos erros, e o handle de um motor nunca vale no outro. A camada e o protocolo dos lotes
 * (`pgzero/hostPresentation.ts`) são os mesmos: o Pygame Zero e o pygame-ce no renderizador do
 * Pygame Zero, o Raylib numa superfície por cima do WebGL dele. No pygame-ce e no Raylib a camada
 * nunca recebe as imagens do jogo: a aparência não aceita `image` (a nave é o formato do collider,
 * com a cor e o nome da vaga). No Raylib 3D o ator vai com as três coordenadas do mundo (a camada
 * projeta com a câmera do jogo), o tamanho em unidades e a direção em três eixos.
 *
 * Desenha a partida compartilhada na camada de quem hospeda do renderizador, só por lotes validados
 * (`pgzero/presentationProtocol.ts`): no navegador pela porta da sessão
 * (`pythonPgzeroPresentation`), no Bun direto no renderizador. O jogo da criança continua rodando
 * por baixo, com os Actors ou Sprites, o laço e o relógio dele, locais; nada dele vai para a partida.
 *
 * O que a ponte garante:
 * - cada ator compartilhado é uma entidade do kernel, com dono e geração; a pose vem do estado
 *   confirmado (ou da previsão do adaptador), nunca de um Actor local. O tamanho é o do collider
 *   declarado nas regras: uma imagem atrasada, ausente ou de outro tamanho não muda posição,
 *   colisão nem regra (ela é só aparência, se o jogo da criança já a carregou);
 * - o quadro do jogo da criança (30, 60 ou 144 por segundo) não muda nada da partida: a entrada
 *   sai como intenção, no máximo 30 por segundo (a última direção vence, os botões esperam a vez),
 *   e o adaptador a junta por tick do kernel;
 * - soltar com modificadores, perder o foco, parar, reiniciar e descartar zeram a direção;
 * - a animação é só desta tela (a pose mostrada desliza; teleporte e respawn pulam);
 * - o placar sai do estado confirmado (times, objetivo, vez e fim), então uma tela que entra,
 *   volta ou recebe o mesmo estado de novo mostra o mesmo placar; o campo privado só no do dono;
 * - câmera e interface são desta tela e nunca viram comando;
 * - só sai o que mudou, um lote por vez; um lote recusado ou a fila cheia recomeçam a camada com
 *   o estado inteiro na próxima mudança;
 * - depois do descarte nada mais é enviado, pintado ou avisado.
 */
import type { EntityDefinition, PlayerInput, RulesArtifact } from '@sistemazero/core/multiplayer'
import {
  isPgzeroPresentationImage,
  isPgzeroPresentationText,
  PGZERO_PRESENTATION_LIMITS,
  PGZERO_PRESENTATION_MIN_WORLD_SIZE,
  PGZERO_PRESENTATION_VERSION,
  type PgzeroPresentationBatch,
  type PgzeroPresentationInput,
  type PgzeroPresentationOperation,
  type PgzeroPresentationPattern,
} from '../../../runtime/python/pgzero/presentationProtocol'
import {
  type AdapterPresentationDescriptor,
  type AuthorizedEntityView,
  type ConfirmedEffect,
  type EngineRuntimeBridge,
  type LocalEntityHandle,
  type ParticipantState,
  PresentationError,
  type RuntimeLifecycleEvent,
  type Unsubscribe,
  validatePresentation,
} from '../adapter-runtime-contract'
import { movementValues, type SimulatorControls } from '../simulator/rulesControls'

/** O lado do renderizador que a ponte usa: a porta da sessão ou o renderizador direto. */
export interface PythonCanvasPresentationTarget {
  apply(batch: PgzeroPresentationBatch): unknown
  subscribeInput(listener: (input: PgzeroPresentationInput) => void): () => void
}

/** O formato do collider de uma definição, em unidades do kernel. */
export interface PythonCanvasShape {
  readonly shape: 'box' | 'circle'
  readonly halfWidth: number
  readonly halfHeight: number
}

/** Aparência aprovada de uma definição (indexada pela chave `kind`, a ordem de `rules.entities`). */
export type PythonCanvasAppearance =
  | {
      /** O ator de uma pessoa: cor e padrão pela vaga, nome "Jogador N", anel no próprio. */
      readonly role: 'player'
      readonly image?: string
    }
  | {
      readonly role: 'item'
      readonly color: string
      readonly pattern?: PgzeroPresentationPattern
      readonly label?: string
      readonly image?: string
      /** Campo verdadeiro que esconde o item (ex.: estrela já pega). */
      readonly hiddenField?: string
      /**
       * Cenário que o próprio jogo desenha (chão, paredes, rampas do Raylib 3D): a entidade
       * continua na partida, mas a camada não pinta nada por cima dela.
       */
      readonly scenery?: true
    }

export interface PythonCanvasBridgeOptions {
  readonly target: PythonCanvasPresentationTarget
  /** Os ids das definições, na ordem de `rules.entities` (a chave `kind`). */
  readonly definitions: readonly string[]
  readonly appearance: readonly (PythonCanvasAppearance | null)[]
  /** O collider de cada definição (`pythonCanvasShapes(rules)`), na mesma ordem. */
  readonly shapes: readonly (PythonCanvasShape | null)[]
  /** Uma cor por vaga (a vaga 1 usa a primeira). */
  readonly palette: readonly string[]
  readonly descriptor: AdapterPresentationDescriptor
  readonly controls: SimulatorControls
  /** Tecla → ação sem argumentos (só as que as regras têm). */
  readonly buttons?: Readonly<Record<string, string>>
  /** Nome de cada time no placar (o id do time, se faltar). */
  readonly teams?: Readonly<Record<string, string>>
  /** O campo privado do dono que aparece no placar dele (sem `private.`), e como chamá-lo. */
  readonly privateField?: { readonly id: string; readonly label: string }
  /**
   * Execução protegida (o Actor da criança vinculado): teclas, toque e botões começam desligados e
   * só valem com a concessão do dono (`acquirePlayerControls`) de um ator próprio e vivo.
   */
  readonly authoringControls?: boolean
  /** O placar do simulador é separado da interface que o jogo da criança desenha. */
  readonly systemHud?: boolean
  /** Falha ao entregar um lote (a camada fica como estava; a ponte avisa e segue). */
  onError?(error: unknown): void
  /** Relógio da entrada (testes). */
  readonly clock?: {
    now(): number
    setTimer(run: () => void, ms: number): unknown
    clearTimer(timer: unknown): void
  }
}

/** O lado do anfitrião: a prévia/harness para, reinicia, limpa ou descarta a execução. */
/** Os motores de canvas Python que a ponte apresenta. */
export type PythonCanvasEngineId =
  | 'python-pgzero'
  | 'python-pygame'
  | 'python-raylib-2d'
  | 'python-raylib-3d'
export interface PythonCanvasRuntimeHost<E extends PythonCanvasEngineId = PythonCanvasEngineId>
  extends EngineRuntimeBridge<E> {
  validateState(state: ParticipantState): void
  /** Concessões só do dono. Soltar uma concessão antiga nunca mexe na que a substituiu. */
  acquirePlayerControls(handle: LocalEntityHandle): Unsubscribe
  followPlayer(handle: LocalEntityHandle): Unsubscribe
  /** Pausa da prévia: solta as teclas e o toque e avisa `stop`. */
  stop(): void
  resume(): void
  /**
   * Nova execução do programa no MESMO alvo (camada nova): os handles morrem e o adaptador recria
   * tudo; o placar da partida continua. Só vale enquanto o alvo vive (o renderizador direto, no
   * Bun). No navegador, uma nova execução é uma sessão nova com outra porta: precisa de outra ponte.
   */
  restart(): void
  /** Remove as réplicas, o placar e a vaga e invalida os handles (troca de sala ou de adaptador). */
  clear(): void
  /** Descarte final. Idempotente. */
  dispose(): void
  /** Espera os lotes já pedidos chegarem ao renderizador. */
  flush(): Promise<void>
  /** O que a ponte mostra (para os testes e os ciclos). */
  counts(): { layer: number; replicas: number; players: number; intents: number }
  /** O estado pessoal desta tela (nunca enviado). */
  personal(): { camera: 'quadro' | 'seguir' }
  /**
   * Um botão da tela (toque, sem teclado): a ação sem argumentos sai pela mesma fila limitada das
   * teclas. `false` se as regras não têm essa ação.
   */
  press(action: string): boolean
  /** Troca a câmera desta tela (quadro inteiro ou seguir a própria nave). Nunca vira comando. */
  toggleCamera(): void
}

interface Replica {
  readonly handle: LocalEntityHandle
  readonly entityId: number
  readonly kind: number
  view: AuthorizedEntityView
}

const MOVE_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
  a: [-1, 0],
  d: [1, 0],
  w: [0, 1],
  s: [0, -1],
}
const DEFAULT_BUTTONS: Readonly<Record<string, string>> = {
  ' ': 'turbo',
  Enter: 'passar',
}
const CAMERA_KEY = 'c'
const OWN_RING = '#facc15'
const PATTERNS: readonly PgzeroPresentationPattern[] = ['solid', 'stripes', 'dots', 'checks']
/** A entrada sai no máximo 30 vezes por segundo. */
export const PGZERO_INTENT_INTERVAL_MS = 1000 / 30
/** Um toque perto do próprio ator (pixels do jogo) não move. */
const POINTER_DEAD_ZONE = 6
/** Um salto maior que isso (unidades do kernel) numa atualização é teleporte: a tela pula. */
const TELEPORT_UNITS = 2
const PENDING_BUTTONS = 4
const SEEN_EFFECTS = 1024

/** Camadas crescem por página: uma ponte nova ou reiniciada nunca reaproveita a de outra. */
let layers = 0
/** Um item por ator na tela, com folga para as remoções; passou disso, recomeça a camada. */
const OUTBOX_LIMIT = 2 * PGZERO_PRESENTATION_LIMITS.actors + 8
const SCENERY_SHAPE: PythonCanvasShape = Object.freeze({
  shape: 'box',
  halfWidth: 0.5,
  halfHeight: 0.5,
})
const COLOR = /^#[0-9a-f]{6}$/i

/** Coordenada dentro do que o protocolo aceita (um lote inválido seria recusado inteiro). */
const clampCoordinate = (value: number) =>
  Number.isFinite(value)
    ? Math.max(
        -PGZERO_PRESENTATION_LIMITS.coordinate,
        Math.min(PGZERO_PRESENTATION_LIMITS.coordinate, value),
      ) + 0
    : 0
const clampSize = (value: number, minimum = 1) =>
  Math.max(
    minimum,
    Math.min(PGZERO_PRESENTATION_LIMITS.size, Number.isFinite(value) ? value : minimum),
  )

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

/** Só o jogo desenha o cenário fixo em 3D. Sensores e corpos em movimento precisam do marcador. */
export function isPythonCanvasScenery(
  dimension: RulesArtifact['dimension'],
  entity: EntityDefinition,
): boolean {
  return (
    dimension === '3d' &&
    entity.owner === 'world' &&
    entity.bodyKind === 'static' &&
    !entity.physics.sensor
  )
}

/**
 * O formato do primeiro collider de cada definição das regras compiladas, na ordem de
 * `rules.entities`: `box` (meias medidas), `sphere` (raio) e `capsule` (meia altura + raio). Sem
 * collider (ou outro formato), `null`.
 */
export function pythonCanvasShapes(rules: unknown): (PythonCanvasShape | null)[] {
  if (!record(rules) || !Array.isArray(rules.entities)) return []
  const assets = new Map<string, Record<string, unknown>>()
  if (Array.isArray(rules.assets))
    for (const asset of rules.assets)
      if (record(asset) && typeof asset.id === 'string') assets.set(asset.id, asset)
  return rules.entities.map((entity): PythonCanvasShape | null => {
    if (!record(entity) || !Array.isArray(entity.colliders)) return null
    const first = entity.colliders[0]
    if (!record(first) || typeof first.assetId !== 'string') return null
    const asset = assets.get(first.assetId)
    if (!asset) return null
    if (asset.kind === 'box' && Array.isArray(asset.halfExtents)) {
      const [x, y] = asset.halfExtents as unknown[]
      if (typeof x === 'number' && typeof y === 'number' && x > 0 && y > 0)
        return { shape: 'box', halfWidth: x, halfHeight: y }
    }
    if (asset.kind === 'sphere' && typeof asset.radius === 'number' && asset.radius > 0)
      return { shape: 'circle', halfWidth: asset.radius, halfHeight: asset.radius }
    if (
      asset.kind === 'capsule' &&
      typeof asset.radius === 'number' &&
      typeof asset.halfHeight === 'number' &&
      asset.radius > 0
    )
      return {
        shape: 'box',
        halfWidth: asset.radius,
        halfHeight: asset.halfHeight + asset.radius,
      }
    return null
  })
}

function operationKey(operation: PgzeroPresentationOperation) {
  switch (operation.op) {
    case 'actor':
    case 'actor-remove':
      return `actor:${operation.id}`
    default:
      return operation.op
  }
}

const ENGINE_NAMES: Readonly<Record<PythonCanvasEngineId, string>> = {
  'python-pgzero': 'Pygame Zero',
  'python-pygame': 'pygame-ce',
  'python-raylib-2d': 'Raylib 2D',
  'python-raylib-3d': 'Raylib 3D',
}
/** Os motores que desenham o próprio personagem nos pixels: a camada não recebe imagem deles. */
const PIXEL_ENGINES: readonly PythonCanvasEngineId[] = [
  'python-pygame',
  'python-raylib-2d',
  'python-raylib-3d',
]

export function createPythonCanvasRuntimeBridge<E extends PythonCanvasEngineId>(
  engineId: E,
  options: PythonCanvasBridgeOptions,
): PythonCanvasRuntimeHost<E> {
  const { target, descriptor, controls, palette } = options
  const engineName = Object.hasOwn(ENGINE_NAMES, engineId) ? ENGINE_NAMES[engineId] : undefined
  if (!engineName) throw new PresentationError('ENGINE_MISMATCH', 'Motor de canvas desconhecido.')
  /** Raylib 3D: o mundo do jogo, projetado pela câmera dele (as outras são telas 2D). */
  const world = engineId === 'python-raylib-3d'
  const dimension = world ? '3d' : '2d'
  if (
    descriptor.engineId !== engineId ||
    descriptor.dimension !== dimension ||
    controls.dimension !== dimension
  )
    throw new PresentationError(
      'ENGINE_MISMATCH',
      `A ponte do ${engineName} só apresenta regras ${dimension.toUpperCase()} do ${engineName}.`,
    )
  if (!palette.length || !palette.every((color) => COLOR.test(color)))
    throw new PresentationError('PRESENTATION_INVALID', 'A paleta precisa de cores #rrggbb.')
  // Tudo o que vira texto ou imagem na camada precisa caber no protocolo: um lote com um campo
  // fora dele seria recusado inteiro, a cada atualização, e a partida nunca apareceria.
  const invalid = (message: string) => new PresentationError('PRESENTATION_INVALID', message)
  for (const appearance of options.appearance) {
    if (!appearance) continue
    // O pygame-ce e o Raylib desenham o personagem nos pixels: a camada nunca recebe as imagens.
    if (appearance.image !== undefined && PIXEL_ENGINES.includes(engineId))
      throw invalid(`No ${engineName} a aparência da partida não usa imagem: ela segue o collider.`)
    if (appearance.image !== undefined && !isPgzeroPresentationImage(appearance.image))
      throw invalid('Imagem da aparência fora do projeto ou do formato aceito.')
    if (appearance.role !== 'item') continue
    if (!COLOR.test(appearance.color)) throw invalid('Item sem cor #rrggbb.')
    if (
      appearance.label !== undefined &&
      !isPgzeroPresentationText(appearance.label, PGZERO_PRESENTATION_LIMITS.labelChars)
    )
      throw invalid(
        `O nome de um item vai até ${PGZERO_PRESENTATION_LIMITS.labelChars} caracteres, sem quebras.`,
      )
  }
  for (const label of Object.values(options.teams ?? {}))
    if (!isPgzeroPresentationText(label, 24))
      throw invalid('O nome de um time vai até 24 caracteres, sem quebras.')
  if (options.privateField && !isPgzeroPresentationText(options.privateField.label, 40))
    throw invalid('O nome do campo privado vai até 40 caracteres, sem quebras.')
  const buttons = options.buttons ?? DEFAULT_BUTTONS
  const now = options.clock?.now ?? (() => performance.now())
  const setTimer = options.clock?.setTimer ?? ((run, ms) => setTimeout(run, ms))
  const clearTimer =
    options.clock?.clearTimer ?? ((timer) => clearTimeout(timer as ReturnType<typeof setTimeout>))
  const playerKinds = new Set(
    options.appearance.flatMap((appearance, kind) => (appearance?.role === 'player' ? [kind] : [])),
  )
  let generation = 1
  let layer = ++layers
  let nextLocalId = 1
  let disposed = false
  let stopped = false
  let ownSlot: number | null = null
  const replicas = new Map<number, Replica>()
  const byEntity = new Map<number, number>()
  /** O que ainda vai sair, uma operação por chave (a mais nova vence). */
  const outbox = new Map<string, PgzeroPresentationOperation>()
  /** A última versão de cada chave entregue ao alvo (ou a caminho). */
  const known = new Map<string, string>()
  const inputListeners = new Set<(input: PlayerInput) => void>()
  const lifecycleListeners = new Set<(event: RuntimeLifecycleEvent) => void>()
  const held = new Set<string>()
  /** Onde o dedo/ponteiro está (pixels do jogo a partir do centro), enquanto apertado. */
  let pointer: { x: number; y: number } | null = null
  let seq = 0
  let lastMove = '0,0'
  let lastIntentAt = Number.NEGATIVE_INFINITY
  let intentTimer: unknown
  let moveWaiting = false
  const buttonsWaiting: string[] = []
  let intents = 0
  let camera: 'quadro' | 'seguir' = 'quadro'
  const authoringControls = options.authoringControls === true
  let controlLease: { replica: Replica } | null = null
  let cameraLease: { replica: Replica } | null = null
  /** Com a execução protegida, a entrada só vale com a concessão do dono. */
  const controlling = () => !authoringControls || controlLease !== null
  /**
   * O placar sai do estado confirmado (times, objetivo, vez e fim), não da soma de efeitos: uma tela
   * que entra, volta ou recebe o mesmo estado de novo mostra o mesmo placar, uma vez só.
   */
  const hud = {
    scores: new Map<string, number>(),
    objective: null as string | null,
    turn: null as number | null,
    finished: false,
    winner: null as number | null,
  }
  /**
   * O placar do último estado conferido, à espera: só vale quando o adaptador aplica as réplicas
   * ou os efeitos desse estado (um pacote recusado depois da conferência não aparece).
   */
  let pendingHud: { slot: number; values: typeof hud } | null = null
  const seenEffects = new Set<string>()
  let scheduled = false
  /** O lote a caminho do alvo (um por vez). */
  let inFlight: Promise<void> | null = null
  /** Um lote falhou ou a fila passou do limite: a próxima mudança manda o estado inteiro. */
  let resyncNeeded = false

  const alive = () => {
    if (disposed)
      throw new PresentationError('DETACHED', `A ponte do ${engineName} já foi descartada.`)
  }

  function report(error: unknown) {
    try {
      options.onError?.(error)
    } catch (failure) {
      console.error(`[multiplayer-adapter] observador de erro do ${engineName} falhou`, failure)
    }
  }

  function emitLifecycle(event: RuntimeLifecycleEvent) {
    for (const listener of [...lifecycleListeners]) {
      try {
        listener(event)
      } catch (error) {
        console.error('[multiplayer-adapter] observador de lifecycle falhou', error)
      }
    }
  }

  function emitInput(action: string, values: readonly number[]) {
    seq++
    intents++
    lastIntentAt = now()
    const input: PlayerInput = { seq, tick: 0, action, values }
    for (const listener of [...inputListeners]) {
      try {
        listener(input)
      } catch (error) {
        console.error('[multiplayer-adapter] observador de entrada falhou', error)
      }
    }
  }

  function canvasPoint(view: AuthorizedEntityView) {
    const scale = descriptor.unitsPerKernelUnit
    const vertical = descriptor.verticalAxis === 'y-down' ? -1 : 1
    return {
      x: clampCoordinate(view.position[0] * scale),
      y: clampCoordinate(vertical * view.position[1] * scale),
    }
  }
  /** Raylib 3D: o ponto do mundo do jogo (unidades, y para cima), que a camada projeta. */
  function worldPoint(view: AuthorizedEntityView) {
    const scale = descriptor.unitsPerKernelUnit
    return {
      x: clampCoordinate(view.position[0] * scale),
      y: clampCoordinate(view.position[1] * scale),
      z: clampCoordinate(view.position[2] * scale),
    }
  }

  function ownPlayer() {
    for (const replica of replicas.values())
      if (playerKinds.has(replica.kind) && replica.view.presentation.owned === true) return replica
    return null
  }

  /** A câmera segue: a concessão do dono ou a escolha pessoal desta tela. */
  const following = () => cameraLease !== null || camera === 'seguir'

  /** A direção pedida agora: o toque vence o teclado; parado, nada. */
  function currentMovement() {
    const movement = controls.movement
    if (!movement) return null
    let x = 0
    let y = 0
    if (!stopped && controlling()) {
      const own = controlLease?.replica ?? ownPlayer()
      const follows = following()
      if (pointer && world) {
        // No mundo 3D o toque é um controle: a direção sai do centro da tela até o dedo (para
        // cima é para a frente), sem depender de onde a câmera do jogo põe o próprio ator.
        const length = Math.hypot(pointer.x, pointer.y)
        if (length > POINTER_DEAD_ZONE) {
          x = Math.round((pointer.x / length) * 100) / 100
          y = Math.round((-pointer.y / length) * 100) / 100
        }
      } else if (pointer && own) {
        // O toque é na tela (y para baixo, câmera desta tela); a direção vai ao kernel (y para cima).
        // No Raylib 2D o toque já chega no mundo do jogo (a câmera dele desfeita pela tela) e a vista
        // "seguir" é a câmera do jogo: não há zoom da camada a desfazer aqui.
        const layerView = follows && engineId !== 'python-raylib-2d'
        const zoom = layerView ? 2 : 1
        const center = layerView ? canvasPoint((cameraLease?.replica ?? own).view) : { x: 0, y: 0 }
        const at = canvasPoint(own.view)
        const dx = center.x + pointer.x / zoom - at.x
        const dy = center.y + pointer.y / zoom - at.y
        const length = Math.hypot(dx, dy)
        if (length > POINTER_DEAD_ZONE) {
          x = Math.round((dx / length) * 100) / 100
          y = Math.round((-dy / length) * 100) / 100
        }
      } else
        for (const key of held) {
          const delta = MOVE_KEYS[key]
          if (delta) {
            x += delta[0]
            y += delta[1]
          }
        }
    }
    x = Math.max(-1, Math.min(1, x)) + 0
    y = Math.max(-1, Math.min(1, y)) + 0
    return {
      movement,
      x,
      y,
      // 2D: [x, y]; 3D: [x, 0, -y] (para cima na tela é para a frente, −z) ou [x, −y].
      values: movementValues({ dimension, movement }, { x, y }).map((value) => value + 0),
    }
  }

  /** Uma intenção por vez, no máximo 30 por segundo: botões na ordem, a direção mais nova. */
  function pumpIntents() {
    if (disposed || intentTimer !== undefined) return
    if (!buttonsWaiting.length && !moveWaiting) return
    const wait = lastIntentAt + PGZERO_INTENT_INTERVAL_MS - now()
    if (wait > 0) {
      intentTimer = setTimer(() => {
        intentTimer = undefined
        pumpIntents()
      }, wait)
      return
    }
    const action = buttonsWaiting.shift()
    if (action !== undefined) emitInput(action, [])
    else {
      moveWaiting = false
      const current = currentMovement()
      const signature = current ? `${current.x},${current.y}` : lastMove
      if (current && signature !== lastMove) {
        lastMove = signature
        emitInput(current.movement.action, current.values)
      }
    }
    if (buttonsWaiting.length || moveWaiting) pumpIntents()
  }

  function requestMovement() {
    const current = currentMovement()
    if (!current) return
    moveWaiting = `${current.x},${current.y}` !== lastMove
    pumpIntents()
  }

  /** Solta tudo e zera a direção na hora (parar, reiniciar, descartar: nunca fica tecla presa). */
  function releaseNow() {
    held.clear()
    pointer = null
    buttonsWaiting.length = 0
    moveWaiting = false
    if (intentTimer !== undefined) clearTimer(intentTimer)
    intentTimer = undefined
    const movement = controls.movement
    if (movement && lastMove !== '0,0') {
      lastMove = '0,0'
      emitInput(
        movement.action,
        movementValues({ dimension, movement }, { x: 0, y: 0 }).map(() => 0),
      )
    }
  }

  const keyOf = (key: string) => (key.length === 1 ? key.toLowerCase() : key)

  function onInput(input: PgzeroPresentationInput) {
    if (disposed) return
    if (input.kind === 'pointer') {
      if (!input.down) {
        if (!pointer) return
        pointer = null
      } else {
        if (stopped || !controlling()) return
        pointer = { x: input.x, y: input.y }
      }
      requestMovement()
      return
    }
    const raw = input.key
    const key = raw === ' ' ? ' ' : keyOf(raw)
    if (!input.down) {
      if (held.delete(key)) requestMovement()
      return
    }
    if (stopped) return
    if (MOVE_KEYS[key]) {
      if (!controlling()) return
      held.add(key)
      requestMovement()
      return
    }
    // Estado pessoal: só esta tela muda.
    if (key === CAMERA_KEY) {
      camera = camera === 'quadro' ? 'seguir' : 'quadro'
      schedule()
      return
    }
    const action = buttons[key] ?? buttons[raw]
    if (
      action &&
      controlling() &&
      controls.buttons.includes(action) &&
      !buttonsWaiting.includes(action) &&
      buttonsWaiting.length < PENDING_BUTTONS
    ) {
      buttonsWaiting.push(action)
      pumpIntents()
    }
  }

  const stopInput = target.subscribeInput(onInput)

  /** Põe na fila só o que muda o que a tela já tem (ou vai ter). */
  function enqueue(operation: PgzeroPresentationOperation, force = false) {
    const key = operationKey(operation)
    if (operation.op === 'actor-remove') {
      known.delete(key)
      outbox.set(key, operation)
    } else {
      const signature = JSON.stringify(
        operation.op === 'actor' ? { ...operation, move: '' } : operation,
      )
      if (!force && known.get(key) === signature) return
      known.set(key, signature)
      outbox.set(key, operation)
    }
    // Atores que nascem e somem enquanto um lote viaja: recomeça a camada.
    if (outbox.size > OUTBOX_LIMIT) {
      outbox.clear()
      resyncNeeded = true
    }
  }

  function appearanceOf(kind: number) {
    const appearance = options.appearance[kind]
    if (!appearance)
      throw new PresentationError('PRESENTATION_INVALID', 'Definição sem aparência aprovada.')
    const shape =
      options.shapes[kind] ??
      // O cenário que o jogo desenha não aparece na camada: o tamanho dele não importa aqui.
      (appearance.role === 'item' && appearance.scenery ? SCENERY_SHAPE : null)
    if (!shape)
      throw new PresentationError(
        'PRESENTATION_INVALID',
        'Definição sem collider declarado: o tamanho não pode vir da imagem.',
      )
    return { appearance, shape }
  }

  function actorOf(
    replica: Replica,
    move: 'glide' | 'snap',
  ): Extract<PgzeroPresentationOperation, { op: 'actor' }> {
    const { appearance, shape } = appearanceOf(replica.kind)
    const { view } = replica
    const scale = descriptor.unitsPerKernelUnit
    const [, , qz, qw] = view.rotation
    // De −180 a 180 graus: o mesmo giro sempre com o mesmo número (a animação vai pelo mais curto).
    const degrees = (2 * Math.atan2(qz, qw) * 180) / Math.PI
    // No mundo 3D a camada mostra um marcador de frente para a câmera: o giro é do jogo.
    const angle =
      world || qz === 0
        ? 0
        : Math.round((((((degrees + 180) % 360) + 360) % 360) - 180) * 100) / 100 + 0
    const minimum = world ? PGZERO_PRESENTATION_MIN_WORLD_SIZE : 1
    const common = {
      op: 'actor' as const,
      id: replica.handle.localId,
      shape: shape.shape,
      ...(world ? worldPoint(view) : canvasPoint(view)),
      w: clampSize(2 * shape.halfWidth * scale, minimum),
      h: clampSize(2 * shape.halfHeight * scale, minimum),
      angle,
      move,
    }
    if (appearance.role === 'player') {
      const slot = view.ownerSlot ?? 0
      const index = Math.max(0, slot - 1)
      return {
        ...common,
        color: palette[index % palette.length]!,
        pattern: PATTERNS[index % PATTERNS.length]!,
        ring: view.presentation.owned === true ? OWN_RING : null,
        label: view.ownerSlot === null ? null : `Jogador ${view.ownerSlot}`,
        visible: true,
        image: appearance.image ?? null,
      }
    }
    return {
      ...common,
      color: appearance.color.toLowerCase(),
      pattern: appearance.pattern ?? 'solid',
      ring: null,
      label: appearance.label ?? null,
      visible:
        appearance.scenery !== true &&
        !(appearance.hiddenField && view.presentation[appearance.hiddenField] === true),
      image: appearance.image ?? null,
    }
  }

  function teamLabel(id: string) {
    return options.teams?.[id] ?? id
  }

  function releaseNativeControl() {
    controlLease = null
    releaseNow()
  }

  function releaseNative(replica?: Replica) {
    if (controlLease && (!replica || controlLease.replica === replica)) releaseNativeControl()
    if (cameraLease && (!replica || cameraLease.replica === replica)) {
      cameraLease = null
      schedule()
    }
  }

  function nativeOwn(handle: LocalEntityHandle) {
    const replica = resolve(handle)
    if (
      !authoringControls ||
      !playerKinds.has(replica.kind) ||
      replica.view.ownerSlot === null ||
      replica.view.presentation.owned !== true
    )
      throw new PresentationError('UNKNOWN_HANDLE', 'Escolha o seu personagem atual da partida.')
    return replica
  }

  function refreshHud() {
    if (options.systemHud === false) {
      enqueue({ op: 'hud', lines: [] })
      return
    }
    const own = ownPlayer()
    const field = options.privateField
    const secret = field ? own?.view.presentation[`private.${field.id}`] : undefined
    const definition = own ? options.definitions[own.kind] : undefined
    const privateValue =
      typeof secret === 'boolean'
        ? secret
          ? 'sim'
          : 'não'
        : typeof secret === 'number'
          ? ((field && definition ? controls.choiceLabel(definition, field.id, secret) : null) ??
            String(secret))
          : null
    const scores = [...hud.scores]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, value]) => `${teamLabel(id)}: ${value}`)
      .join(' · ')
    const lines = [
      resultText() ??
        (hud.turn === null
          ? null
          : hud.turn === ownSlot
            ? 'Sua vez'
            : `Vez do Jogador ${hud.turn}`),
      [scores, hud.objective === null ? '' : `Objetivo: ${hud.objective}`]
        .filter(Boolean)
        .join(' · ') || null,
      field && privateValue !== null ? `${field.label}: ${privateValue}` : null,
      `Câmera: ${following() ? 'seguir' : 'quadro'}`,
    ].filter((line): line is string => line !== null)
    enqueue({
      op: 'hud',
      lines: lines
        .slice(0, PGZERO_PRESENTATION_LIMITS.hudLines)
        .map((line) => line.slice(0, PGZERO_PRESENTATION_LIMITS.hudChars)),
    })
  }

  function enqueueView() {
    const own = cameraLease?.replica ?? ownPlayer()
    const follows = following() && own !== null
    const center = follows ? canvasPoint(own.view) : { x: 0, y: 0 }
    enqueue({ op: 'view', zoom: follows ? 2 : 1, x: center.x, y: center.y })
  }

  function resultText() {
    if (!hud.finished) return null
    return hud.winner === null ? 'Fim da partida' : `Fim: o Jogador ${hud.winner} venceu`
  }

  function enqueueNotice() {
    enqueue({ op: 'notice', text: resultText() })
  }

  /** Camada nova com tudo o que a ponte mostra agora (depois de uma falha ou da fila cheia). */
  function resync() {
    resyncNeeded = false
    layer = ++layers
    known.clear()
    outbox.clear()
    for (const replica of replicas.values()) enqueue(actorOf(replica, 'snap'))
  }

  /** Manda o próximo lote, se nenhum estiver a caminho. */
  function pump() {
    if (disposed || inFlight || !outbox.size) return
    const operations: PgzeroPresentationOperation[] = []
    for (const [key, operation] of outbox) {
      if (operations.length >= PGZERO_PRESENTATION_LIMITS.operations) break
      operations.push(operation)
      outbox.delete(key)
    }
    const batch: PgzeroPresentationBatch = {
      version: PGZERO_PRESENTATION_VERSION,
      layer,
      operations,
    }
    const delivery = (async () => {
      try {
        await target.apply(batch)
      } catch (error) {
        if (disposed) return
        report(error)
        // A tela pode ter ficado com qualquer parte: o próximo envio leva tudo numa camada nova.
        outbox.clear()
        resyncNeeded = true
      }
    })()
    inFlight = delivery.finally(() => {
      inFlight = null
      pump()
    })
  }

  function schedule() {
    if (scheduled || disposed) return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      if (disposed) return
      for (let attempt = 0; attempt < 2; attempt++) {
        if (resyncNeeded) resync()
        refreshHud()
        enqueueView()
        enqueueNotice()
        // A fila pode ter passado do limite agora mesmo: o estado inteiro sai numa camada nova.
        if (!resyncNeeded) break
      }
      pump()
    })
  }

  function resolve(handle: LocalEntityHandle): Replica {
    alive()
    if (handle.engineId !== engineId)
      throw new PresentationError('ENGINE_MISMATCH', 'Handle de outro motor.')
    if (handle.generation !== generation)
      throw new PresentationError(
        'STALE_HANDLE',
        `Handle de uma execução anterior do ${engineName}.`,
      )
    const replica = replicas.get(handle.localId)
    if (!replica || replica.handle !== handle)
      throw new PresentationError('UNKNOWN_HANDLE', 'Réplica inexistente.')
    return replica
  }

  /**
   * Esquece as réplicas e começa uma camada nova (o renderizador descarta a anterior). Numa sala
   * nova (`clear`) o placar e a vaga também recomeçam; numa nova execução (`restart`) continuam.
   */
  function renew(room: 'same' | 'new') {
    releaseNative()
    replicas.clear()
    byEntity.clear()
    outbox.clear()
    known.clear()
    resyncNeeded = false
    if (room === 'new') {
      ownSlot = null
      hud.scores.clear()
      hud.objective = null
      hud.turn = hud.winner = null
      hud.finished = false
      pendingHud = null
      seenEffects.clear()
    }
    generation++
    layer = ++layers
  }

  /** O estado conferido foi aplicado (réplicas ou efeitos): o placar dele passa a valer. */
  function commitHud() {
    if (!pendingHud) return
    ownSlot = pendingHud.slot
    Object.assign(hud, pendingHud.values)
    pendingHud = null
    schedule()
  }

  function place(replica: Replica, view: AuthorizedEntityView, fresh: boolean) {
    commitHud()
    const before = replica.view.position
    const jump = Math.hypot(
      view.position[0] - before[0],
      view.position[1] - before[1],
      view.position[2] - before[2],
    )
    if (view.ownerSlot !== replica.view.ownerSlot) releaseNative(replica)
    replica.view = view
    if (view.presentation.owned !== true || view.ownerSlot === null) releaseNative(replica)
    if (view.presentation.owned === true && playerKinds.has(replica.kind)) {
      ownSlot = view.ownerSlot
      // O dedo continua apontando para o mesmo lugar: a direção acompanha o próprio ator.
      if (pointer) requestMovement()
    }
    enqueue(actorOf(replica, fresh || jump > TELEPORT_UNITS ? 'snap' : 'glide'))
    schedule()
  }

  const host: PythonCanvasRuntimeHost<E> = {
    engineId,
    acquirePlayerControls(handle) {
      const replica = nativeOwn(handle)
      // Sempre uma concessão nova, mesmo para o mesmo ator: a limpeza antiga não faz mal.
      releaseNativeControl()
      const lease = { replica }
      controlLease = lease
      return () => {
        if (controlLease !== lease) return
        releaseNativeControl()
      }
    },
    followPlayer(handle) {
      const replica = nativeOwn(handle)
      const lease = { replica }
      cameraLease = lease
      schedule()
      return () => {
        if (cameraLease !== lease) return
        cameraLease = null
        schedule()
      }
    },
    findBoundEntity(entityId) {
      alive()
      const localId = byEntity.get(entityId)
      return localId === undefined ? null : (replicas.get(localId)?.handle ?? null)
    },
    createReplica(view) {
      alive()
      const presentation = validatePresentation(view.presentation)
      if (byEntity.has(view.entityId))
        throw new PresentationError(
          'ENTITY_ALREADY_BOUND',
          `A entidade ${view.entityId} já tem réplica.`,
        )
      const kind = typeof presentation.kind === 'number' ? presentation.kind : -1
      appearanceOf(kind)
      const handle: LocalEntityHandle = Object.freeze({
        engineId,
        localId: nextLocalId++,
        generation,
      })
      const replica: Replica = { handle, entityId: view.entityId, kind, view }
      replicas.set(handle.localId, replica)
      byEntity.set(view.entityId, handle.localId)
      place(replica, view, true)
      return handle
    },
    applyReplica(handle, view) {
      const replica = resolve(handle)
      validatePresentation(view.presentation)
      if (view.entityId !== replica.entityId)
        throw new PresentationError('UNKNOWN_HANDLE', 'Handle ligado a outra entidade.')
      place(replica, view, false)
    },
    removeReplica(handle) {
      const replica = resolve(handle)
      releaseNative(replica)
      replicas.delete(handle.localId)
      byEntity.delete(replica.entityId)
      enqueue({ op: 'actor-remove', id: handle.localId })
      schedule()
    },
    presentEffect(effect: ConfirmedEffect) {
      alive()
      commitHud()
      // Cada efeito aparece uma vez só, mesmo que chegue de novo (reconexão, pacote repetido).
      if (seenEffects.has(effect.effectId)) return
      seenEffects.add(effect.effectId)
      if (seenEffects.size > SEEN_EFFECTS) {
        const oldest = seenEffects.values().next().value
        if (oldest !== undefined) seenEffects.delete(oldest)
      }
      switch (effect.kind) {
        case 'score':
        case 'objective':
        case 'turn':
        case 'result':
          // O placar já veio do estado confirmado deste mesmo pacote; o efeito só repinta.
          break
        case 'teleport': {
          // Respawn ou teleporte: a tela pula para a pose nova, sem deslizar pelo caminho.
          const localId = effect.entityId === null ? undefined : byEntity.get(effect.entityId)
          const replica = localId === undefined ? undefined : replicas.get(localId)
          if (replica) enqueue(actorOf(replica, 'snap'), true)
          break
        }
        default:
          // Nascer, sumir e dono chegam pelas réplicas.
          return
      }
      schedule()
    },
    validateState(state) {
      alive()
      const owners = new Set<number>()
      for (const entity of state.publicState.entities) {
        const kind = options.definitions.indexOf(entity.definitionId)
        if (kind < 0 || !playerKinds.has(kind)) continue
        if (entity.ownerSlot === null || owners.has(entity.ownerSlot))
          throw new PresentationError(
            'STATE_INVALID',
            'Cada pessoa tem um ator só na partida, e ele tem dono.',
          )
        owners.add(entity.ownerSlot)
      }
      // O placar desta tela sai do estado que acabou de ser conferido (vale quando for aplicado).
      const { publicState, privateState } = state
      const objective = publicState.objectives[0]
      pendingHud = {
        slot: privateState.playerSlot,
        values: {
          scores: new Map(publicState.teams.map((team) => [team.teamId, team.score])),
          objective: objective ? `${objective.progress}/${objective.target}` : null,
          turn: publicState.mode === 'turn-based' ? publicState.currentPlayer : null,
          finished: publicState.finished,
          winner: publicState.winner,
        },
      }
    },
    subscribeInput(listener) {
      alive()
      inputListeners.add(listener)
      const current = currentMovement()
      if (current?.values.some((value) => value !== 0)) {
        try {
          listener({ seq: ++seq, tick: 0, action: current.movement.action, values: current.values })
        } catch (error) {
          inputListeners.delete(listener)
          throw error
        }
      }
      return () => {
        inputListeners.delete(listener)
      }
    },
    subscribeLifecycle(listener): Unsubscribe {
      alive()
      lifecycleListeners.add(listener)
      return () => {
        lifecycleListeners.delete(listener)
      }
    },
    stop() {
      if (disposed || stopped) return
      releaseNow()
      stopped = true
      emitLifecycle('stop')
    },
    resume() {
      if (disposed) return
      stopped = false
    },
    restart() {
      alive()
      releaseNow()
      renew('same')
      schedule()
      emitLifecycle('restart')
    },
    clear() {
      alive()
      releaseNow()
      renew('new')
      schedule()
    },
    dispose() {
      if (disposed) return
      releaseNow()
      // A partida sai da tela: uma camada nova e vazia (o programa da criança pode continuar).
      try {
        void Promise.resolve(
          target.apply({ version: PGZERO_PRESENTATION_VERSION, layer: ++layers, operations: [] }),
        ).catch(() => {})
      } catch {
        // A tela já fechou: nada a tirar.
      }
      // Revogar antes dos observadores: eles podem descartar de novo ou tentar usar a ponte.
      disposed = true
      emitLifecycle('dispose')
      stopInput()
      replicas.clear()
      byEntity.clear()
      outbox.clear()
      known.clear()
      inputListeners.clear()
      lifecycleListeners.clear()
      seenEffects.clear()
    },
    async flush() {
      await new Promise<void>((done) => queueMicrotask(done))
      while (inFlight) await inFlight
    },
    counts() {
      let players = 0
      for (const replica of replicas.values()) if (playerKinds.has(replica.kind)) players++
      return { layer, replicas: replicas.size, players, intents }
    },
    personal: () => ({ camera: following() ? 'seguir' : 'quadro' }),
    press(action) {
      alive()
      if (stopped || !controlling() || !controls.buttons.includes(action)) return false
      if (!buttonsWaiting.includes(action) && buttonsWaiting.length < PENDING_BUTTONS) {
        buttonsWaiting.push(action)
        pumpIntents()
      }
      return true
    },
    toggleCamera() {
      alive()
      camera = camera === 'quadro' ? 'seguir' : 'quadro'
      schedule()
    },
  }
  return host
}
