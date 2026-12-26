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
  CAMPAIGN_STAGE_STRIDE,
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
}

/**
 * A aventura na partida (MP-35, lote C), pela porta nativa do motor: as fases na ordem do
 * projeto e a fase que a tela mostra. Com ela, a ponte põe cada réplica na fase dela (o kernel
 * guarda as fases lado a lado) e esconde o que é de outra fase.
 */
export interface Game2dAdvancedCampaignView {
  stages(): readonly Readonly<{ id: string; width: number; height: number }>[]
  show(index: number): boolean
}

/** Como as teclas viram as ações de entrada das regras. */
export interface Game2dAdvancedControls {
  /** A ação de andar e pular: `(x: -1..1, jump: boolean)`. */
  readonly movement: { readonly action: string } | null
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
    const [first, second] = args
    if (
      !movement &&
      args.length === 2 &&
      first?.valueType?.kind === 'number' &&
      first.valueType.minimum === -1 &&
      first.valueType.maximum === 1 &&
      second?.valueType?.kind === 'boolean'
    )
      movement = { action: action.id }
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
  let campaignStages: readonly Readonly<{ id: string; width: number; height: number }>[] = []
  /** A fase da aventura que a tela mostra (-1: a partida não está numa fase da aventura). */
  let campaignIndex = -1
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

  /** Andar muda quando a direção muda; pular é um pulso (vale no tick do aperto). */
  function emitMovement(jump: boolean) {
    if (!controls.movement) return
    const x = horizontal()
    if (x === lastX && !jump) return
    lastX = x
    emitInput(controls.movement.action, [x, jump ? 1 : 0])
  }

  const keyOf = (event: AdvancedKeyboardLike) =>
    typeof event.key === 'string' ? event.key.toLowerCase() : ''

  const onKeyDown = (event: AdvancedKeyboardLike) => {
    if (disposed || stopped) return
    const key = keyOf(event)
    if (key in MOVE_KEYS) {
      held.add(key)
      emitMovement(false)
      return
    }
    if (JUMP_KEYS.has(key)) {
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
    if (appearance)
      replica.character.color =
        view.presentation.owned === true && appearance.ownColor
          ? appearance.ownColor
          : appearance.color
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
      if (controls.movement && horizontal() !== 0) {
        seq++
        try {
          listener({ seq, tick: 0, action: controls.movement.action, values: [horizontal(), 0] })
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
