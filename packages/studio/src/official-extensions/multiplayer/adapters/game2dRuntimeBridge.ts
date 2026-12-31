/**
 * Ponte de apresentação do Jogo 2D (trecho da MP-34 usado pelo harness da MP-33).
 *
 * Dirige um runtime REAL do Jogo 2D (`window.SZGame2D`) só pela API pública tipada em
 * `game-2d/runtimeContract.ts`; não altera o texto do runtime nem roda física. As réplicas são
 * sprites comuns do motor, criados, movidos e destruídos aqui; o resto do jogo (cenário, HUD,
 * sprites individuais) continua do jeito que o projeto fez.
 *
 * Fronteiras do runtime que esta ponte respeita:
 * - a ponte não registra `onStart`: isso mudaria o `restart()` de um jogo individual sem
 *   preparação (o runtime só avisa e não reinicia quando não há `onStart`);
 * - o `restart()` do próprio jogo limpa os loops de quadro, mas não destrói sprites: as réplicas
 *   continuam (a partida é do kernel, não do jogo local) e o desenho volta na próxima aplicação;
 * - o restart da EXECUÇÃO vem do anfitrião (`host.restart()`), que reinicia o jogo, invalida os
 *   handles e avisa `restart` ao adaptador;
 * - cada ponte tem o seu id de loop: descartar uma ponte antiga não apaga o desenho da nova.
 */
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import type {
  GameTwoDContext,
  GameTwoDRuntimeApi,
  GameTwoDSprite,
} from '../../game-2d/runtimeContract'
import {
  type AdapterPresentationDescriptor,
  type AuthorizedEntityView,
  type ConfirmedEffect,
  type Game2dRuntimeBridge,
  type LocalEntityHandle,
  PresentationError,
  type RuntimeLifecycleEvent,
  type Unsubscribe,
  validatePresentation,
} from '../adapter-runtime-contract'
import type { SimulatorControls } from '../simulator/rulesControls'

/** O recorte da API do runtime que a ponte usa. */
export type Game2dBridgeApi = Pick<
  GameTwoDRuntimeApi,
  | 'createSprite'
  | 'destroySprite'
  | 'setPosition'
  | 'setOpacity'
  | 'drawSprite'
  | 'gameLoop'
  | 'restart'
  | 'stageWidth'
  | 'stageHeight'
  | 'blink'
  | 'createTextSprite'
  | 'setSpriteText'
  | 'setTextStyle'
>

/** O que a ponte lê de um evento da janela (teclado, perda de foco, visibilidade). */
export interface KeyboardLike {
  readonly key?: unknown
  readonly repeat?: unknown
}
export type Game2dControl = 'left' | 'right' | 'up' | 'down' | 'primary' | 'secondary'
export interface Game2dControlEvent {
  readonly control: Game2dControl
  readonly pressed: boolean
}
export interface Game2dEventTarget {
  addEventListener(type: string, listener: (event: KeyboardLike) => void): void
  removeEventListener(type: string, listener: (event: KeyboardLike) => void): void
  /** Physical controls use their own intent source, never synthetic keyboard events. */
  subscribeControls?(listener: (event: Game2dControlEvent) => void): () => void
}

/** Aparência aprovada de uma definição (vem dos assets do projeto, nunca do jogador). */
export interface Game2dReplicaAppearance {
  readonly w: number
  readonly h: number
  readonly color: string
  /** Cor da réplica do próprio jogador, para ele se reconhecer. */
  readonly ownColor?: string
  readonly image?: string | null
  /** Campo de apresentação que, verdadeiro, esconde a réplica (ex.: `field.taken`). */
  readonly hiddenWhen?: string
  /** Nunca desenhada (o cenário da aventura do Jogo 2D Avançado, MP-35). */
  readonly hidden?: boolean
  /** Só no Jogo 2D Avançado: o bloco da aventura que a partida tira da fase (MP-35). */
  readonly tile?: '?' | 'B'
  /** Só no Jogo 2D Avançado: a cor pela forma do herói da aventura (MP-35). */
  readonly colorByField?: Readonly<{ field: string; colors: readonly string[] }>
  /** Só no Jogo 2D Avançado: o aviso que o guardião derrotado dá ao projeto (MP-35). */
  readonly defeatNotice?: string
}

export interface Game2dBridgeOptions {
  /** Owner-only surface availability. Does not grant control of a sprite. */
  readonly onControlsActive?: (active: boolean) => void
  readonly api: Game2dBridgeApi
  /** A janela deste jogador: teclado, perda de foco e visibilidade. */
  readonly events: Game2dEventTarget
  /** O contexto de desenho do palco do projeto. */
  readonly context: () => GameTwoDContext | null
  /** Indexada pela chave `kind` do catálogo (ordem de `rules.entities`). */
  readonly appearance: readonly Game2dReplicaAppearance[]
  readonly descriptor: AdapterPresentationDescriptor
  readonly controls: Pick<SimulatorControls, 'movement' | 'buttons'>
  /** Private native layout and renderer. Ordinary harnesses retain their existing loop. */
  readonly presentation?: {
    stageSize(): Readonly<{ width: number; height: number }> | null
    render(draw: () => void): Unsubscribe
  }
}

/** O lado do anfitrião: a prévia/harness para, limpa ou descarta a execução. */
export interface Game2dRuntimeHost extends Game2dRuntimeBridge {
  /** A prévia reiniciou a execução: o jogo recomeça, os handles morrem e o adaptador recria. */
  restart(): void
  /** A execução parou (pausa da prévia): solta as teclas e avisa `stop`. */
  stop(): void
  /** Volta a aceitar teclas depois de `stop`. */
  resume(): void
  /** Remove todas as réplicas e invalida os handles (troca de sala ou de adaptador). */
  clear(): void
  /** Descarte final: réplicas, loop, listeners e assinaturas. Idempotente. */
  dispose(): void
}

interface Replica {
  readonly handle: LocalEntityHandle
  readonly entityId: number
  readonly sprite: GameTwoDSprite
  kind: number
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
/** As ações sem argumento, na ordem dos botões das regras: Espaço e Enter. */
export const GAME_2D_BUTTON_KEYS: readonly string[] = [' ', 'Enter']
const BUTTON_KEYS = GAME_2D_BUTTON_KEYS

/** Ângulo em z do quaternion, no sentido do motor (no canvas y-down, o giro inverte). */
export function game2dSpriteAngle(
  descriptor: AdapterPresentationDescriptor,
  rotation: readonly [number, number, number, number],
): number {
  const angle = 2 * Math.atan2(rotation[2], rotation[3])
  return descriptor.verticalAxis === 'y-down' ? -angle : angle
}

let bridgeInstances = 0
const applyMethod = Reflect.apply
const bindMethod = Function.prototype.bind

/** Converte a posição do kernel para o canto superior esquerdo do sprite, em pixels do palco. */
export function game2dSpritePosition(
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

export function createGame2dRuntimeBridge(options: Game2dBridgeOptions): Game2dRuntimeHost {
  const { events, descriptor, controls } = options
  const readStage = options.presentation?.stageSize.bind(options.presentation)
  const registerPresentation = options.presentation?.render.bind(options.presentation)
  // The child may replace SZGame2D methods after bootstrap. Keep only the official methods
  // captured before its scripts, including creation/removal which expose native references.
  const capture = <K extends keyof Game2dBridgeApi>(key: K): Game2dBridgeApi[K] =>
    applyMethod(bindMethod, options.api[key], [options.api])
  const api: Game2dBridgeApi = {
    createSprite: capture('createSprite'),
    destroySprite: capture('destroySprite'),
    setPosition: capture('setPosition'),
    setOpacity: capture('setOpacity'),
    drawSprite: capture('drawSprite'),
    gameLoop: capture('gameLoop'),
    restart: capture('restart'),
    stageWidth: capture('stageWidth'),
    stageHeight: capture('stageHeight'),
    blink: capture('blink'),
    createTextSprite: capture('createTextSprite'),
    setSpriteText: capture('setSpriteText'),
    setTextStyle: capture('setTextStyle'),
  }
  if (descriptor.engineId !== 'game-2d' || descriptor.dimension !== '2d')
    throw new PresentationError('ENGINE_MISMATCH', 'A ponte do Jogo 2D só apresenta regras 2D.')
  let generation = 1
  let nextLocalId = 1
  let disposed = false
  let stopped = false
  let stopDraw: (() => void) | null = null
  const loopId = `mp:replicas:${++bridgeInstances}`
  let hud: GameTwoDSprite | null = null
  const replicas = new Map<number, Replica>()
  const byEntity = new Map<number, number>()
  const inputListeners = new Set<(input: PlayerInput) => void>()
  const lifecycleListeners = new Set<(event: RuntimeLifecycleEvent) => void>()
  const held = new Set<string>()
  const heldControls = new Set<Game2dControl>()
  let seq = 0
  let lastMove = '0,0'

  const alive = () => {
    if (disposed) throw new PresentationError('DETACHED', 'A ponte do Jogo 2D já foi descartada.')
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

  function currentMovement() {
    const movement = controls.movement
    if (!movement) return null
    let x = 0
    let y = 0
    if (!stopped)
      for (const key of held) {
        const delta = MOVE_KEYS[key]
        if (delta) {
          x += delta[0]
          y += delta[1]
        }
      }
    if (!stopped) {
      x += Number(heldControls.has('right')) - Number(heldControls.has('left'))
      y += Number(heldControls.has('up')) - Number(heldControls.has('down'))
    }
    x = Math.max(-1, Math.min(1, x))
    y = Math.max(-1, Math.min(1, y))
    return {
      movement,
      x,
      y,
      values: Array.from({ length: movement.arity }, (_, i) => (i === 0 ? x : i === 1 ? y : 0)),
    }
  }

  function emitMovement() {
    const current = currentMovement()
    if (!current) return
    const { movement, x, y, values } = current
    const signature = `${x},${y}`
    if (signature === lastMove) return
    lastMove = signature
    // Regras 2D: os dois eixos vêm primeiro; um argumento extra (pular) fica em zero.
    emitInput(movement.action, values)
  }

  const keyOf = (event: KeyboardLike) =>
    typeof event.key !== 'string'
      ? ''
      : event.key.length === 1
        ? event.key.toLowerCase()
        : event.key

  const onKeyDown = (event: KeyboardLike) => {
    if (disposed || stopped) return
    const key = keyOf(event)
    if (MOVE_KEYS[key]) {
      held.add(key)
      emitMovement()
      return
    }
    const button = BUTTON_KEYS.indexOf(key)
    if (button >= 0 && event.repeat !== true && controls.buttons[button])
      emitInput(controls.buttons[button], [])
  }
  const onKeyUp = (event: KeyboardLike) => {
    if (held.delete(keyOf(event))) emitMovement()
  }
  const releaseAll = () => {
    held.clear()
    heldControls.clear()
    emitMovement()
  }
  const onControl = ({ control, pressed }: Game2dControlEvent) => {
    if (disposed || (pressed && stopped)) return
    const previous = heldControls.has(control)
    if (pressed) heldControls.add(control)
    else heldControls.delete(control)
    if (control === 'primary' || control === 'secondary') {
      const action = controls.buttons[control === 'primary' ? 0 : 1]
      if (pressed && !previous && action) emitInput(action, [])
    } else emitMovement()
  }

  function stageSize() {
    return readStage ? readStage() : { width: api.stageWidth(), height: api.stageHeight() }
  }

  function place(replica: Replica, view: AuthorizedEntityView) {
    replica.view = view
    const stage = stageSize()
    if (!stage) return
    const appearance = options.appearance[replica.kind]
    const size = { w: replica.sprite.w, h: replica.sprite.h }
    const { x, y } = game2dSpritePosition(descriptor, stage, size, view.position)
    api.setPosition(replica.sprite, x, y)
    replica.sprite.angle = game2dSpriteAngle(descriptor, view.rotation)
    const hidden = appearance?.hiddenWhen
      ? view.presentation[appearance.hiddenWhen] === true
      : false
    api.setOpacity(replica.sprite, hidden ? 0 : 100)
    if (appearance)
      replica.sprite.color =
        view.presentation.owned === true && appearance.ownColor
          ? appearance.ownColor
          : appearance.color
  }

  function draw() {
    const context = options.context()
    if (!context) return
    for (const replica of replicas.values()) {
      // Native startup has no physical stage until the authored document configures it.
      // Reproject the retained canonical view against the current logical layout before paint.
      if (readStage) {
        if (!readStage()) return
        place(replica, replica.view)
      }
      api.drawSprite(context, replica.sprite)
    }
    if (hud) api.drawSprite(context, hud)
  }

  /**
   * Garante o loop de desenho. Registrar de novo com o mesmo id e a mesma função não duplica nada;
   * depois de um `restart()` do jogo (que limpa os loops), devolve o desenho das réplicas.
   */
  function ensureDraw() {
    if (registerPresentation) {
      if (!stopDraw) stopDraw = registerPresentation(draw)
    } else stopDraw = api.gameLoop(draw, loopId)
  }

  function resolve(handle: LocalEntityHandle): Replica {
    alive()
    if (handle.engineId !== 'game-2d')
      throw new PresentationError('ENGINE_MISMATCH', 'Handle de outro motor.')
    if (handle.generation !== generation)
      throw new PresentationError('STALE_HANDLE', 'Handle de uma execução anterior do jogo.')
    const replica = replicas.get(handle.localId)
    if (!replica || replica.handle !== handle)
      throw new PresentationError('UNKNOWN_HANDLE', 'Réplica inexistente.')
    return replica
  }

  /** Remove as réplicas e invalida os handles; o placar some só na troca de sala ou no descarte. */
  function destroyAll(keepHud: boolean) {
    for (const replica of replicas.values()) api.destroySprite(replica.sprite)
    replicas.clear()
    byEntity.clear()
    if (hud && !keepHud) {
      api.destroySprite(hud)
      hud = null
    }
    generation++
  }

  function showText(text: string) {
    if (!hud) {
      hud = api.createTextSprite(text, 8, 8)
      api.setTextStyle(hud, 14, '#ffffff')
    } else api.setSpriteText(hud, text)
  }

  events.addEventListener('keydown', onKeyDown)
  events.addEventListener('keyup', onKeyUp)
  events.addEventListener('blur', releaseAll)
  events.addEventListener('visibilitychange', releaseAll)
  const stopControlInput = events.subscribeControls?.(onControl)
  ensureDraw()

  const host: Game2dRuntimeHost = {
    engineId: 'game-2d',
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
      const sprite = api.createSprite({
        w: appearance.w,
        h: appearance.h,
        color: appearance.color,
        image: appearance.image ?? null,
      })
      const handle: LocalEntityHandle = Object.freeze({
        engineId: 'game-2d',
        localId: nextLocalId++,
        generation,
      })
      const replica: Replica = { handle, entityId: view.entityId, sprite, kind, view }
      replicas.set(handle.localId, replica)
      byEntity.set(view.entityId, handle.localId)
      place(replica, view)
      ensureDraw()
      return handle
    },
    applyReplica(handle, view) {
      const replica = resolve(handle)
      validatePresentation(view.presentation)
      if (view.entityId !== replica.entityId)
        throw new PresentationError('UNKNOWN_HANDLE', 'Handle ligado a outra entidade.')
      place(replica, view)
      ensureDraw()
    },
    removeReplica(handle) {
      const replica = resolve(handle)
      api.destroySprite(replica.sprite)
      replicas.delete(handle.localId)
      byEntity.delete(replica.entityId)
    },
    presentEffect(effect: ConfirmedEffect) {
      alive()
      ensureDraw()
      switch (effect.kind) {
        case 'score':
          showText(`Pontos: ${typeof effect.value === 'number' ? effect.value : 0}`)
          return
        case 'objective':
          showText(`Objetivo: ${typeof effect.value === 'number' ? effect.value : 0}`)
          return
        case 'turn':
          if (
            effect.value &&
            typeof effect.value === 'object' &&
            effect.value.kind === 'player-ref'
          )
            showText(`Vez do Jogador ${effect.value.slot}`)
          return
        case 'result':
          showText('Fim da partida')
          return
        case 'reaction': {
          for (const replica of replicas.values())
            if (options.appearance[replica.kind]?.ownColor) api.blink(replica.sprite, 30)
          return
        }
        default:
          // Nascer, sumir, teletransporte e dono chegam pelas réplicas.
          return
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
      stopped = true
      releaseAll()
      emitLifecycle('stop')
    },
    resume() {
      if (disposed) return
      stopped = false
    },
    restart() {
      alive()
      api.restart()
      destroyAll(true)
      ensureDraw()
      emitLifecycle('restart')
    },
    clear() {
      alive()
      destroyAll(false)
    },
    dispose() {
      if (disposed) return
      disposed = true
      stopControlInput?.()
      emitLifecycle('dispose')
      destroyAll(false)
      stopDraw?.()
      stopDraw = null
      events.removeEventListener('keydown', onKeyDown)
      events.removeEventListener('keyup', onKeyUp)
      events.removeEventListener('blur', releaseAll)
      events.removeEventListener('visibilitychange', releaseAll)
      inputListeners.clear()
      lifecycleListeners.clear()
      held.clear()
    },
  }
  return host
}
