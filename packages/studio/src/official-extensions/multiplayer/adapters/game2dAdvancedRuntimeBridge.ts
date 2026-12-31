/**
 * Ponte de apresentação do Jogo 2D Avançado (MP-35).
 *
 * Dirige um runtime REAL do Jogo 2D Avançado (`window.SZGameKit`) só pela API pública de
 * `game-2d-advanced/runtimeContract.ts`; não altera o texto do runtime, não roda a campanha local
 * nem física: o kernel decide e a ponte mostra. As réplicas são personagens comuns do motor,
 * desenhados por um gancho de desenho da própria ponte.
 *
 * Fronteiras do runtime que esta ponte respeita:
 * - ganchos `onDraw`/`onDrawHud` não têm remoção: cada registro leva um token e só o token atual
 *   desenha; os anteriores ficam inertes até o próximo reset do projeto, que os apaga;
 * - `runProject`/`restartGame` de um projeto com fábrica apagam todos os ganchos: o anfitrião
 *   passa a fábrica do projeto por `host.projectFactory(fn)`, que registra os ganchos da ponte de
 *   novo a cada execução da fábrica, mesmo quando a fábrica da criança lança erro. Se o anfitrião
 *   não embrulhar a fábrica, o `host.restart()` registra de novo por conta própria;
 * - o motor não tem "destruir personagem": remover a réplica é parar de desenhá-la e soltá-la;
 * - a ponte não registra `onGameStart` nem chama `runProject`.
 */
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import type { GameKitEntity, GameKitRuntimeApi } from '../../game-2d-advanced/runtimeContract'
import {
  type AdapterPresentationDescriptor,
  type AuthorizedEntityView,
  type ConfirmedEffect,
  type Game2dAdvancedRuntimeBridge,
  type LocalEntityHandle,
  PresentationError,
  type RuntimeLifecycleEvent,
  type Unsubscribe,
  validatePresentation,
} from '../adapter-runtime-contract'
import {
  CAMPAIGN_NOTICES_GLOBAL,
  CAMPAIGN_STAGE_STRIDE,
  CAMPAIGN_TRIGGERS_GLOBAL,
  campaignStageIndex,
  campaignStageOfX,
} from './game2dAdvancedCampaignIds'
import type { Game2dControl, Game2dControlEvent } from './game2dRuntimeBridge'

/** O recorte da API do runtime que a ponte usa. */
export type Game2dAdvancedBridgeApi = Pick<
  GameKitRuntimeApi,
  | 'createCharacter'
  | 'placeCharacter'
  | 'drawCharacter'
  | 'onDraw'
  | 'onDrawHud'
  | 'setOpacity'
  | 'setAngle'
  | 'drawText'
  | 'cameraShake'
  | 'cameraFollow'
  | 'restartGame'
  | 'width'
  | 'height'
>

export interface AdvancedKeyboardLike {
  readonly key?: unknown
  readonly repeat?: unknown
}
export interface Game2dAdvancedEventTarget {
  addEventListener(type: string, listener: (event: AdvancedKeyboardLike) => void): void
  removeEventListener(type: string, listener: (event: AdvancedKeyboardLike) => void): void
  /** Controles de toque do anfitrião (os mesmos do Jogo 2D): ↑ pula, A e B são os botões. */
  subscribeControls?(listener: (event: Game2dControlEvent) => void): () => void
}

/** Aparência aprovada de uma definição (vem dos assets do projeto, nunca do jogador). */
export interface Game2dAdvancedReplicaAppearance {
  readonly w: number
  readonly h: number
  readonly color: string
  /** Cor da réplica do próprio jogador, para ele se reconhecer. */
  readonly ownColor?: string
  readonly image?: string | null
  /** Campo de apresentação que, verdadeiro, esconde a réplica (ex.: `field.taken`). */
  readonly hiddenWhen?: string
  /** Nunca desenhada: o chão e os espinhos da aventura são o cenário da fase (MP-35). */
  readonly hidden?: boolean
  /**
   * O bloco da aventura que a cabeçada tira da fase (`?` ou `B`): a tela desenha a peça no
   * cenário enquanto a réplica existe e troca por vazio quando ela some.
   */
  readonly tile?: '?' | 'B'
  /**
   * A cor pelo valor de um campo numérico (a forma do herói da aventura: forte e invencível têm
   * as cores da campanha); vazio ou sem o valor, a cor de sempre.
   */
  readonly colorByField?: Readonly<{ field: string; colors: readonly string[] }>
  /**
   * O campo numérico com o aviso da campanha que a réplica dá quando o kernel a tira do mundo na
   * fase mostrada (o guardião derrotado, MP-35): a tela avisa o projeto com esse número.
   */
  readonly defeatNotice?: string
}

/**
 * A aventura na partida (MP-35, lote C), pela porta nativa do motor: as fases na ordem do
 * projeto e a fase que a tela mostra. Com ela, a ponte põe cada réplica na fase dela (o kernel
 * guarda as fases lado a lado) e esconde o que é de outra fase.
 */
export interface Game2dAdvancedCampaignView {
  stages(): readonly Readonly<{
    id: string
    width: number
    height: number
    /** As peças da fase como o projeto definiu (para achar os blocos que a partida tira). */
    tiles?: readonly string[]
  }>[]
  show(index: number): boolean
  /** Troca uma peça do cenário da fase mostrada (só `.`, `?` e `B`): o bloco que a partida tirou. */
  setTile?(column: number, row: number, tile: string): boolean
  /** Avisa o projeto do gatilho de número `number` (de 1, na ordem das fases), como a campanha. */
  emit?(number: number): boolean
  /** Avisa o projeto de um aviso da campanha que a partida decidiu (`campaignNotice`). */
  notify?(number: number): boolean
}

/** Como as teclas viram as ações de entrada das regras. */
export interface Game2dAdvancedControls {
  /**
   * A ação de andar e pular: `(x: -1..1, jump: boolean)`. Na aventura (`campaign`), as teclas da
   * campanha: `(x: -1..1, y: -1..1, correr: 0..1, segurando: boolean, pulo: boolean)`, com cima e
   * baixo, correr, o pulo segurado e o aperto do pulo (MP-35, peças da campanha). Visto de cima
   * (`topDown`), como o "mover com as setas" do motor: `(x: -1..1, y: -1..1)`, sem pulo (MP-51).
   */
  readonly movement: {
    readonly action: string
    readonly campaign?: boolean
    readonly topDown?: boolean
  } | null
  /** Ações de entrada sem argumento (ex.: passar a vez). */
  readonly buttons: readonly string[]
}

interface RulesShape {
  actions?: readonly {
    id?: unknown
    trigger?: unknown
    arguments?: readonly { valueType?: { kind?: unknown; minimum?: unknown; maximum?: unknown } }[]
  }[]
}

/** Lê das regras compiladas a ação de andar/pular e os botões (sem reescrever nenhuma regra). */
export function game2dAdvancedControls(rules: unknown): Game2dAdvancedControls {
  const actions = ((rules ?? {}) as RulesShape).actions ?? []
  let movement: Game2dAdvancedControls['movement'] = null
  const buttons: string[] = []
  for (const action of actions) {
    if (action.trigger !== 'input' || typeof action.id !== 'string') continue
    const args = action.arguments ?? []
    const kinds = args.map((argument) => {
      const type = argument.valueType
      if (type?.kind === 'boolean') return 'b'
      if (type?.kind !== 'number') return '?'
      return type.minimum === -1 && type.maximum === 1
        ? 'a'
        : type.minimum === 0 && type.maximum === 1
          ? 'u'
          : '?'
    })
    const signature = kinds.join('')
    if (!movement && signature === 'ab') movement = { action: action.id }
    else if (!movement && signature === 'aa') movement = { action: action.id, topDown: true }
    else if (!movement && signature === 'aaubb') movement = { action: action.id, campaign: true }
    else if (args.length === 0) buttons.push(action.id)
  }
  return { movement, buttons }
}

export interface Game2dAdvancedBridgeOptions {
  readonly api: Game2dAdvancedBridgeApi
  /** A janela deste jogador: teclado, perda de foco e visibilidade. */
  readonly events: Game2dAdvancedEventTarget
  /** Indexada pela chave `kind` do catálogo de apresentação (ordem de `rules.entities`). */
  readonly appearance: readonly Game2dAdvancedReplicaAppearance[]
  readonly descriptor: AdapterPresentationDescriptor
  readonly controls: Game2dAdvancedControls
  /**
   * A fase privada de desenho do motor (variante Multiplayer, `present` da porta nativa). Com ela
   * a ponte não registra ganchos `onDraw`/`onDrawHud` (que o `runProject` da criança apaga):
   * as réplicas são desenhadas no fim do passe de mundo e o placar depois do HUD do projeto.
   */
  readonly presentation?: {
    stageSize(): Readonly<{ width: number; height: number }> | null
    render(draw: () => void, drawHud: () => void): Unsubscribe
  }
  readonly campaign?: Game2dAdvancedCampaignView
}

/** O lado do anfitrião: a prévia passa a fábrica do projeto, para, reinicia ou descarta. */
export interface Game2dAdvancedRuntimeHost extends Game2dAdvancedRuntimeBridge {
  /** Embrulha a fábrica do projeto (`runProject`): a ponte volta a desenhar a cada execução. */
  projectFactory(factory: () => void): () => void
  /** A prévia reiniciou a execução: o jogo recomeça, os handles morrem e o adaptador recria. */
  restart(): void
  /** A execução parou (pausa da prévia): solta as teclas e avisa `stop`. */
  stop(): void
  /** Volta a aceitar teclas depois de `stop`. */
  resume(): void
  /** Remove todas as réplicas e invalida os handles (troca de sala ou de adaptador). */
  clear(): void
  /**
   * A fase das regras do estado confirmado (antes de aplicar as réplicas dele). Numa fase da
   * aventura, a tela mostra o cenário dela e a câmera segue o próprio herói.
   */
  campaignPhase(phaseId: string): void
  /** Descarte final: réplicas, ganchos, listeners e assinaturas. Idempotente. */
  dispose(): void
}

interface Replica {
  readonly handle: LocalEntityHandle
  readonly entityId: number
  readonly character: GameKitEntity
  kind: number
  /** A entidade é do jogador desta janela (catálogo `owned`). */
  owned: boolean
  /** A última vista aplicada (a troca de fase põe de novo todas as réplicas). */
  view: AuthorizedEntityView
}

const MOVE_KEYS: Readonly<Record<string, number>> = {
  arrowleft: -1,
  arrowright: 1,
  a: -1,
  d: 1,
}
/** Pular, como no mapa padrão do motor (`runtime/campaignInput.ts`). */
const JUMP_KEYS: ReadonlySet<string> = new Set([' ', 'arrowup', 'w', 'x'])
/**
 * Na aventura, as teclas da campanha (`proBindings` de `runtime/campaignInput.ts`): cima e baixo
 * nas setas e em W/S, pular no espaço e no X, correr no Shift e no Z.
 */
const CAMPAIGN_VERTICAL_KEYS: Readonly<Record<string, number>> = {
  arrowup: 1,
  w: 1,
  arrowdown: -1,
  s: -1,
}
const CAMPAIGN_JUMP_KEYS: ReadonlySet<string> = new Set([' ', 'x'])
const CAMPAIGN_RUN_KEYS: ReadonlySet<string> = new Set(['shift', 'z'])
/** Ações sem argumento: Enter e E, na ordem dos botões das regras. */
const BUTTON_KEYS: readonly string[] = ['enter', 'e']

/** Converte a posição do kernel para o canto superior esquerdo do personagem, em px do palco. */
export function game2dAdvancedPosition(
  descriptor: AdapterPresentationDescriptor,
  stage: { width: number; height: number },
  size: { w: number; h: number },
  position: readonly [number, number, number],
): { x: number; y: number } {
  const scale = descriptor.unitsPerKernelUnit
  const originX = descriptor.origin === 'stage-center' ? stage.width / 2 : 0
  const originY = descriptor.origin === 'stage-center' ? stage.height / 2 : 0
  const vertical = descriptor.verticalAxis === 'y-down' ? -1 : 1
  return {
    x: originX + position[0] * scale - size.w / 2,
    y: originY + vertical * position[1] * scale - size.h / 2,
  }
}

/** Ângulo em z do quaternion, em GRAUS (o `setAngle` do motor), no sentido do canvas. */
export function game2dAdvancedAngle(
  descriptor: AdapterPresentationDescriptor,
  rotation: readonly [number, number, number, number],
): number {
  const degrees = (2 * Math.atan2(rotation[2], rotation[3]) * 180) / Math.PI
  return descriptor.verticalAxis === 'y-down' ? -degrees : degrees
}

export function createGame2dAdvancedRuntimeBridge(
  options: Game2dAdvancedBridgeOptions,
): Game2dAdvancedRuntimeHost {
  const { api, events, descriptor, controls } = options
  if (descriptor.engineId !== 'game-2d-advanced' || descriptor.dimension !== '2d')
    throw new PresentationError(
      'ENGINE_MISMATCH',
      'A ponte do Jogo 2D Avançado só apresenta regras 2D.',
    )
  let generation = 1
  let nextLocalId = 1
  let disposed = false
  let stopped = false
  /** Só o gancho com este token desenha (os ganchos do motor não têm remoção). */
  let drawToken = 0
  let hudText = ''
  const replicas = new Map<number, Replica>()
  const byEntity = new Map<number, number>()
  const inputListeners = new Set<(input: PlayerInput) => void>()
  const lifecycleListeners = new Set<(event: RuntimeLifecycleEvent) => void>()
  const held = new Set<string>()
  const heldControls = new Set<Game2dControl>()
  let seq = 0
  let lastX = 0
  /** Quantas vezes a fábrica embrulhada rodou (para saber se o restart já registrou os ganchos). */
  let factoryRuns = 0
  const readStage = options.presentation?.stageSize.bind(options.presentation)
  const campaign = options.campaign
  let campaignStages: ReturnType<Game2dAdvancedCampaignView['stages']> = []
  /** As peças que são blocos da partida (as aparências com `tile`). */
  const blockTiles = new Set<string>(
    options.appearance.flatMap((entry) => (entry.tile ? [entry.tile] : [])),
  )
  /** A fase da aventura que a tela mostra (-1: a partida não está numa fase da aventura). */
  let campaignIndex = -1
  /**
   * As réplicas com aviso de derrota que saíram neste estado (a reconciliação tira a réplica
   * antes de a ponte receber o efeito `despawn` do mesmo tick): a entidade, a geração, a fase em
   * que estava e o número do aviso.
   */
  const departed = new Map<number, { stage: number; notice: number }>()
  let followed: GameKitEntity | null = null
  const registerPresentation = options.presentation?.render.bind(options.presentation)
  let stopPresentation: Unsubscribe | null = null

  const alive = () => {
    if (disposed)
      throw new PresentationError('DETACHED', 'A ponte do Jogo 2D Avançado já foi descartada.')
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
    // O tick é carimbado pelo adaptador em `collectInput`; aqui só a ordem local importa.
    const input: PlayerInput = { seq, tick: 0, action, values }
    for (const listener of [...inputListeners]) {
      try {
        listener(input)
      } catch (error) {
        console.error('[multiplayer-adapter] observador de entrada falhou', error)
      }
    }
  }

  function horizontal(): number {
    if (stopped) return 0
    let x = 0
    for (const key of held) x += MOVE_KEYS[key] ?? 0
    if (heldControls.has('left')) x -= 1
    if (heldControls.has('right')) x += 1
    return Math.max(-1, Math.min(1, x))
  }

  /** Na aventura, as teclas da campanha: cima/baixo, correr e o pulo segurado. */
  const campaignKeys = controls.movement?.campaign === true
  /** Visto de cima: as setas e WASD andam nos dois eixos, e não há pulo. */
  const topDownKeys = controls.movement?.topDown === true
  let lastCampaign = ''
  function vertical(): number {
    if (stopped) return 0
    let y = 0
    for (const key of held) y += CAMPAIGN_VERTICAL_KEYS[key] ?? 0
    if (heldControls.has('up')) y += 1
    if (heldControls.has('down')) y -= 1
    return Math.max(-1, Math.min(1, y))
  }
  const holding = (keys: ReadonlySet<string>) => !stopped && [...held].some((key) => keys.has(key))
  /** Os valores da ação de andar: na aventura, `[x, y, correr, segurando, pulo]`. */
  function movementValues(jump: boolean): number[] {
    const x = horizontal()
    if (topDownKeys) return [x, vertical()]
    if (!campaignKeys) return [x, jump ? 1 : 0]
    // No toque, a seta de cima sobe a escada, nada para cima e pula, como na campanha.
    const jumpHeld = holding(CAMPAIGN_JUMP_KEYS) || (!stopped && heldControls.has('up'))
    return [x, vertical(), holding(CAMPAIGN_RUN_KEYS) ? 1 : 0, jumpHeld ? 1 : 0, jump ? 1 : 0]
  }

  /**
   * Andar muda quando a direção muda; pular é um pulso (vale no tick do aperto). Na aventura, o
   * pulo segurado, cima/baixo e correr também são contínuos: a ação sai quando um deles muda.
   */
  function emitMovement(jump: boolean) {
    if (!controls.movement) return
    const values = movementValues(jump)
    if (campaignKeys || topDownKeys) {
      const key = values.slice(0, 4).join(',')
      if (key === lastCampaign && !jump) return
      lastCampaign = key
    } else {
      const x = values[0]!
      if (x === lastX && !jump) return
      lastX = x
    }
    emitInput(controls.movement.action, values)
  }

  const keyOf = (event: AdvancedKeyboardLike) =>
    typeof event.key === 'string' ? event.key.toLowerCase() : ''

  const onKeyDown = (event: AdvancedKeyboardLike) => {
    if (disposed || stopped) return
    const key = keyOf(event)
    if (campaignKeys) {
      if (key in MOVE_KEYS || key in CAMPAIGN_VERTICAL_KEYS || CAMPAIGN_RUN_KEYS.has(key)) {
        held.add(key)
        emitMovement(false)
        return
      }
      if (CAMPAIGN_JUMP_KEYS.has(key)) {
        const first = !held.has(key)
        held.add(key)
        emitMovement(first && event.repeat !== true)
        return
      }
    } else if (key in MOVE_KEYS || (topDownKeys && key in CAMPAIGN_VERTICAL_KEYS)) {
      held.add(key)
      emitMovement(false)
      return
    }
    if (!topDownKeys && JUMP_KEYS.has(key)) {
      if (event.repeat !== true) emitMovement(true)
      return
    }
    const button = BUTTON_KEYS.indexOf(key)
    if (button >= 0 && event.repeat !== true && controls.buttons[button])
      emitInput(controls.buttons[button], [])
  }
  const onKeyUp = (event: AdvancedKeyboardLike) => {
    if (held.delete(keyOf(event))) emitMovement(false)
  }
  const releaseAll = () => {
    held.clear()
    heldControls.clear()
    emitMovement(false)
  }
  const onControl = ({ control, pressed }: Game2dControlEvent) => {
    if (disposed || (pressed && stopped)) return
    const previous = heldControls.has(control)
    if (pressed) heldControls.add(control)
    else heldControls.delete(control)
    if (control === 'primary' || control === 'secondary') {
      const action = controls.buttons[control === 'primary' ? 0 : 1]
      if (pressed && !previous && action) emitInput(action, [])
    } else if (campaignKeys) {
      emitMovement(control === 'up' && pressed && !previous)
    } else if (topDownKeys) {
      emitMovement(false)
    } else if (control === 'up') {
      if (pressed && !previous) emitMovement(true)
    } else if (control !== 'down') emitMovement(false)
  }

  function stageSize() {
    return (readStage ? readStage() : null) ?? { width: api.width(), height: api.height() }
  }

  /**
   * Na aventura: o canto do personagem em px da fase dele (x a partir do começo da fase, y para
   * baixo a partir do topo), ou `null` quando ele está em outra fase que não a da tela.
   */
  function campaignPlace(
    size: { w: number; h: number },
    position: readonly [number, number, number],
  ): { x: number; y: number } | null {
    const index = campaignStageOfX(position[0])
    const stage = campaignStages[index]
    if (index !== campaignIndex || !stage) return null
    const scale = descriptor.unitsPerKernelUnit
    return {
      x: (position[0] - index * CAMPAIGN_STAGE_STRIDE) * scale - size.w / 2,
      y: (stage.height - position[1]) * scale - size.h / 2,
    }
  }

  /** A câmera segue o próprio herói pela fase (o mundo é o tamanho da fase). */
  function follow(replica: Replica) {
    const stage = campaignStages[campaignIndex]
    if (!stage || followed === replica.character) return
    followed = replica.character
    const scale = descriptor.unitsPerKernelUnit
    api.cameraFollow(replica.character, stage.width * scale, stage.height * scale)
  }

  /** A célula (coluna e linha da fase mostrada) de um bloco da aventura, ou `null` fora dela. */
  function blockCell(position: readonly number[]): { column: number; row: number } | null {
    const index = campaignStageOfX(position[0]!)
    const stage = campaignStages[index]
    if (index !== campaignIndex || !stage) return null
    return {
      column: Math.floor(position[0]! - index * CAMPAIGN_STAGE_STRIDE),
      row: Math.floor(stage.height - position[1]!),
    }
  }
  /** O cenário da fase mostrada: a peça do bloco enquanto a réplica dele existe. */
  function showBlock(replica: Replica, present: boolean) {
    const tile = options.appearance[replica.kind]?.tile
    const cell = tile && campaign?.setTile ? blockCell(replica.view.position) : null
    if (tile && cell) campaign?.setTile?.(cell.column, cell.row, present ? tile : '.')
  }
  /** Ao mostrar uma fase: os blocos dela saem do cenário e voltam os que ainda existem. */
  function showBlocks() {
    const stage = campaignStages[campaignIndex]
    if (!blockTiles.size || !stage?.tiles || !campaign?.setTile) return
    for (const [row, line] of stage.tiles.entries())
      for (let column = 0; column < line.length; column++)
        if (blockTiles.has(line.charAt(column))) campaign.setTile(column, row, '.')
    for (const replica of replicas.values()) showBlock(replica, true)
  }

  function place(replica: Replica, view: AuthorizedEntityView) {
    replica.view = view
    const appearance = options.appearance[replica.kind]
    const size = { w: replica.character.w, h: replica.character.h }
    const inCampaign = campaign && campaignIndex >= 0
    const spot = inCampaign
      ? campaignPlace(size, view.position)
      : game2dAdvancedPosition(descriptor, stageSize(), size, view.position)
    if (spot) api.placeCharacter(replica.character, spot.x, spot.y)
    api.setAngle(replica.character, game2dAdvancedAngle(descriptor, view.rotation))
    const hidden =
      appearance?.hidden === true ||
      (inCampaign && !spot) ||
      (appearance?.hiddenWhen ? view.presentation[appearance.hiddenWhen] === true : false)
    api.setOpacity(replica.character, hidden ? 0 : 100)
    if (inCampaign && spot && view.presentation.owned === true) follow(replica)
    replica.owned = view.presentation.owned === true
    if (appearance) {
      const byField = appearance.colorByField
      const value = byField ? view.presentation[byField.field] : undefined
      const formColor = byField && typeof value === 'number' ? byField.colors[value] : undefined
      replica.character.color = formColor
        ? formColor
        : view.presentation.owned === true && appearance.ownColor
          ? appearance.ownColor
          : appearance.color
    }
    if (appearance?.tile) showBlock(replica, true)
  }

  function drawReplicas() {
    if (disposed) return
    for (const replica of replicas.values())
      if (options.appearance[replica.kind]?.hidden !== true) api.drawCharacter(replica.character)
  }
  function drawHud() {
    if (disposed || !hudText) return
    api.drawText(hudText, 12, 24, 16, '#ffffff')
  }

  /** Registra os ganchos de desenho com um token novo; os anteriores ficam inertes. */
  function registerHooks() {
    if (registerPresentation) {
      // A fase privada sobrevive ao recomeço e ao `runProject`: registra uma vez só.
      if (!stopPresentation && !disposed)
        stopPresentation = registerPresentation(drawReplicas, drawHud)
      return
    }
    const token = ++drawToken
    api.onDraw(() => {
      if (token === drawToken) drawReplicas()
    })
    api.onDrawHud(() => {
      if (token === drawToken) drawHud()
    })
  }

  function resolve(handle: LocalEntityHandle): Replica {
    alive()
    if (handle.engineId !== 'game-2d-advanced')
      throw new PresentationError('ENGINE_MISMATCH', 'Handle de outro motor.')
    if (handle.generation !== generation)
      throw new PresentationError('STALE_HANDLE', 'Handle de uma execução anterior do jogo.')
    const replica = replicas.get(handle.localId)
    if (!replica || replica.handle !== handle)
      throw new PresentationError('UNKNOWN_HANDLE', 'Réplica inexistente.')
    return replica
  }

  /** Solta as réplicas e invalida os handles; o placar some só na troca de sala ou no descarte. */
  function dropAll(keepHud: boolean) {
    replicas.clear()
    byEntity.clear()
    departed.clear()
    followed = null
    if (!keepHud) hudText = ''
    generation++
  }

  events.addEventListener('keydown', onKeyDown)
  events.addEventListener('keyup', onKeyUp)
  events.addEventListener('blur', releaseAll)
  events.addEventListener('visibilitychange', releaseAll)
  const stopControlInput = events.subscribeControls?.(onControl)
  registerHooks()

  const host: Game2dAdvancedRuntimeHost = {
    engineId: 'game-2d-advanced',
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
      const appearance = options.appearance[kind]
      if (!appearance)
        throw new PresentationError('PRESENTATION_INVALID', 'Definição sem aparência aprovada.')
      const character = api.createCharacter({
        trackHitbox: false,
        w: appearance.w,
        h: appearance.h,
        color: appearance.color,
        ...(appearance.image ? { image: appearance.image } : {}),
      })
      const handle: LocalEntityHandle = Object.freeze({
        engineId: 'game-2d-advanced',
        localId: nextLocalId++,
        generation,
      })
      const replica: Replica = {
        handle,
        entityId: view.entityId,
        character,
        kind,
        owned: presentation.owned === true,
        view,
      }
      replicas.set(handle.localId, replica)
      byEntity.set(view.entityId, handle.localId)
      place(replica, view)
      return handle
    },
    applyReplica(handle, view) {
      const replica = resolve(handle)
      validatePresentation(view.presentation)
      if (view.entityId !== replica.entityId)
        throw new PresentationError('UNKNOWN_HANDLE', 'Handle ligado a outra entidade.')
      place(replica, view)
    },
    removeReplica(handle) {
      const replica = resolve(handle)
      replicas.delete(handle.localId)
      byEntity.delete(replica.entityId)
      showBlock(replica, false)
      const field = options.appearance[replica.kind]?.defeatNotice
      const notice = field ? replica.view.presentation[field] : undefined
      if (typeof notice === 'number')
        departed.set(replica.entityId, {
          stage: campaignStageOfX(replica.view.position[0]),
          notice,
        })
    },
    presentEffect(effect: ConfirmedEffect) {
      alive()
      switch (effect.kind) {
        case 'score':
          hudText = `Pontos: ${typeof effect.value === 'number' ? effect.value : 0}`
          return
        case 'objective':
          hudText = `Moedas: ${typeof effect.value === 'number' ? effect.value : 0}`
          return
        case 'turn':
          if (
            effect.value &&
            typeof effect.value === 'object' &&
            effect.value.kind === 'player-ref'
          )
            hudText = `Vez do Jogador ${effect.value.slot}`
          return
        case 'result':
          hudText = 'Fim da partida'
          return
        case 'shared-value':
          // O gatilho da aventura que a partida disparou e os outros avisos da campanha: esta tela
          // avisa o projeto (MP-35).
          if (effect.entityId === null && typeof effect.value === 'number') {
            if (effect.subjectId === CAMPAIGN_TRIGGERS_GLOBAL) campaign?.emit?.(effect.value)
            else if (effect.subjectId === CAMPAIGN_NOTICES_GLOBAL) campaign?.notify?.(effect.value)
          }
          return
        case 'despawn': {
          // O kernel tirou do mundo uma réplica com aviso de derrota (o guardião, MP-35). Saindo da
          // fase que a tela mostra, ele foi derrotado nela; de outra fase, foi a troca de fase
          // (`proLoadStage` refaz os personagens), que não avisa.
          const gone = effect.entityId === null ? undefined : departed.get(effect.entityId)
          if (!gone || effect.entityId === null) return
          departed.delete(effect.entityId)
          if (gone.stage === campaignIndex) campaign?.notify?.(gone.notice)
          return
        }
        case 'teleport': {
          // Respawn do próprio herói: um tremor de câmera local, uma vez por efeito.
          const localId = effect.entityId === null ? undefined : byEntity.get(effect.entityId)
          const replica = localId === undefined ? undefined : replicas.get(localId)
          if (replica?.owned) api.cameraShake(6, 0.3)
          return
        }
        default:
          // Nascer, sumir e dono chegam pelas réplicas.
          return
      }
    },
    subscribeInput(listener) {
      alive()
      inputListeners.add(listener)
      // Um adaptador novo (recomeço da sala) recebe a tecla que já está segurada.
      const values = movementValues(false)
      if (controls.movement && values.some((value) => value !== 0)) {
        seq++
        try {
          listener({ seq, tick: 0, action: controls.movement.action, values })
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
    projectFactory(factory) {
      return () => {
        factoryRuns++
        try {
          factory()
        } finally {
          // A fábrica roda depois do reset do projeto, que apagou todos os ganchos; um erro da
          // criança não pode deixar a partida sem desenho.
          if (!disposed) registerHooks()
        }
      }
    },
    campaignPhase(phaseId) {
      alive()
      if (!campaign) return
      const index = campaignStageIndex(phaseId)
      if (index === campaignIndex) return
      // As fases vêm do motor desta tela, na ordem em que o projeto as definiu (a mesma do
      // compilador); a fase que a tela não conhece fica sem cenário e sem réplicas.
      campaignStages = campaign.stages()
      campaignIndex = index >= 0 && campaign.show(index) ? index : -1
      followed = null
      showBlocks()
      for (const replica of replicas.values()) place(replica, replica.view)
    },
    restart() {
      alive()
      dropAll(true)
      const runs = factoryRuns
      api.restartGame()
      // Fábrica sem embrulho (ou projeto sem fábrica): os ganchos são registrados aqui. Os
      // anteriores, se ainda existirem, ficam inertes pelo token.
      if (factoryRuns === runs) registerHooks()
      emitLifecycle('restart')
    },
    stop() {
      if (disposed || stopped) return
      stopped = true
      releaseAll()
      emitLifecycle('stop')
    },
    resume() {
      if (disposed) return
      stopped = false
    },
    clear() {
      alive()
      dropAll(false)
    },
    dispose() {
      if (disposed) return
      disposed = true
      emitLifecycle('dispose')
      dropAll(false)
      drawToken++
      const stop = stopPresentation
      stopPresentation = null
      stop?.()
      events.removeEventListener('keydown', onKeyDown)
      events.removeEventListener('keyup', onKeyUp)
      events.removeEventListener('blur', releaseAll)
      events.removeEventListener('visibilitychange', releaseAll)
      stopControlInput?.()
      inputListeners.clear()
      lifecycleListeners.clear()
      held.clear()
      heldControls.clear()
    },
  }
  return host
}
