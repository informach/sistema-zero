/** Protected Frame owner. Tokens name local captures; only confirmed entities allow adoption. */
import {
  type EntityStateView,
  MULTIPLAYER_LIMITS_V1,
  type PlayerSlot,
} from '@sistemazero/core/multiplayer'
import type {
  LocalEntityHandle,
  ParticipantState,
  Unsubscribe,
} from '../../../official-extensions/multiplayer/adapter-runtime-contract'
import { PresentationError } from '../../../official-extensions/multiplayer/adapter-runtime-contract'
import type { PythonTurtleRuntimeHost } from '../../../official-extensions/multiplayer/adapters/pythonTurtleRuntimeBridge'
import { PgzeroNativeAppearanceError, readPgzeroNativeAppearance } from '../pgzero/nativeAppearance'
import { PygameNativeAppearanceError, readPygameNativeAppearance } from '../pygame/nativeAppearance'
import { RaylibNativeAppearanceError, readRaylibNativeAppearance } from '../raylib/nativeAppearance'
import { readTurtleNativeAppearance, TurtleNativeAppearanceError } from '../turtle/nativeAppearance'
import type { TurtleRenderer } from '../turtle/renderer'
import type { TurtleNativeCommand, TurtleNativeResult } from './nativeProtocol'

/** The renderer's local adoption receipt (Turtle items, the Pygame Zero Actor image or the pygame-ce Sprite). */
export interface NativeFrameBinding {
  replace(raw: string): void
  release(): void
  preserve(): void
  retire(): void
}
/** What the Frame owner needs from an engine's presentation bridge (MP-39/MP-40). */
export interface NativeFrameBase {
  validateState(state: ParticipantState): void
  findBoundEntity(entityId: number): LocalEntityHandle | null
  removeReplica(handle: LocalEntityHandle): void
  acquirePlayerControls(handle: LocalEntityHandle): Unsubscribe
  followPlayer(handle: LocalEntityHandle): Unsubscribe
  counts(): { readonly layer: number }
  flush(): Promise<void>
  restart(): void
  clear(): void
  dispose(): void
}
/** The engine's adoption port in its renderer and the reader of its native model. */
export interface NativeFrameEngine {
  readonly native: {
    epoch(): number
    adopt(epoch: number, layer: number, spriteId: number, raw: string): NativeFrameBinding
  }
  readonly readModel: (raw: string) => { readonly actorId: number }
  readonly isModelError: (error: unknown) => boolean
  readonly tokenPrefix: string
}

interface Bound {
  readonly entity: EntityStateView
  readonly handle: LocalEntityHandle
  readonly layer: number
  readonly receipt: NativeFrameBinding
}
interface Capture {
  readonly token: string
  readonly actorId: number
  readonly epoch: number
  source: string
  bound: Bound | null
  controls: (() => void) | null
  camera: (() => void) | null
}
const unavailable: TurtleNativeResult = Object.freeze({ ok: false, reason: 'unavailable' })
const invalid: TurtleNativeResult = Object.freeze({ ok: false, reason: 'invalid' })
const done: TurtleNativeResult = Object.freeze({ ok: true, token: null })

/**
 * The caller retains this in the admitted Frame. Neither this object nor the renderer enters
 * Python. Runtime validation is called by the canonical adapter before reconciliation. Ending
 * the program releases input/callback ownership, but its native appearance remains until the
 * room presentation removes that entity, changes generation, or closes.
 */
export function createTurtleFrameOwner(options: {
  readonly base: PythonTurtleRuntimeHost
  readonly native: TurtleRenderer['native']
  readonly playerSlot: PlayerSlot
  readonly seatEpoch: number
}) {
  return createNativeFrameOwner(options.base, {
    playerSlot: options.playerSlot,
    seatEpoch: options.seatEpoch,
    engine: {
      native: options.native,
      readModel: readTurtleNativeAppearance,
      isModelError: (error) => error instanceof TurtleNativeAppearanceError,
      tokenPrefix: 'turtle',
    },
  })
}

/**
 * Pygame Zero (MP-40 layer): the renderer adopts the child's Actor image for a layer actor. The
 * Pygame Zero screen is never replaced inside one execution, so its source epoch is constant.
 */
export function createPgzeroFrameOwner<H extends NativeFrameBase>(options: {
  readonly base: H
  readonly presentation: {
    adopt(layer: number, id: number, raw: string): NativeFrameBinding
  }
  readonly playerSlot: PlayerSlot
  readonly seatEpoch: number
}) {
  const adopt = options.presentation.adopt.bind(options.presentation)
  return createNativeFrameOwner(options.base, {
    playerSlot: options.playerSlot,
    seatEpoch: options.seatEpoch,
    engine: {
      native: {
        epoch: () => 1,
        adopt: (_epoch, layer, spriteId, raw) => adopt(layer, spriteId, raw),
      },
      readModel: readPgzeroNativeAppearance,
      isModelError: (error) => error instanceof PgzeroNativeAppearanceError,
      tokenPrefix: 'pgzero',
    },
  })
}

/**
 * pygame-ce (MP-41, a mesma camada do MP-40): o Sprite vinculado da criança continua desenhado pelo
 * jogo, nos pixels da tela, na pose confirmada; a camada deixa de pintar o corpo daquele ator. A
 * tela do pygame-ce nunca é trocada dentro de uma execução: a época da fonte é constante.
 */
export function createPygameFrameOwner<H extends NativeFrameBase>(options: {
  readonly base: H
  readonly presentation: {
    adoptSprite(layer: number, id: number, raw: string): NativeFrameBinding
  }
  readonly playerSlot: PlayerSlot
  readonly seatEpoch: number
}) {
  const adopt = options.presentation.adoptSprite.bind(options.presentation)
  return createNativeFrameOwner(options.base, {
    playerSlot: options.playerSlot,
    seatEpoch: options.seatEpoch,
    engine: {
      native: {
        epoch: () => 1,
        adopt: (_epoch, layer, spriteId, raw) => adopt(layer, spriteId, raw),
      },
      readModel: (raw) => ({ actorId: readPygameNativeAppearance(raw).spriteId }),
      isModelError: (error) => error instanceof PygameNativeAppearanceError,
      tokenPrefix: 'pygame',
    },
  })
}

/**
 * Raylib 2D e 3D (MP-42/MP-43, a mesma camada, por cima do WebGL do Raylib): o struct vinculado da
 * criança continua desenhado pelo jogo, na pose confirmada; a camada deixa de pintar o corpo
 * daquele ator. A janela do Raylib nunca é trocada dentro de uma execução: a época é constante.
 */
export function createRaylibFrameOwner<H extends NativeFrameBase>(options: {
  readonly base: H
  readonly presentation: {
    adoptRaylib(layer: number, id: number, raw: string): NativeFrameBinding
  }
  readonly playerSlot: PlayerSlot
  readonly seatEpoch: number
  readonly tokenPrefix: 'raylib2d' | 'raylib3d'
}) {
  const adopt = options.presentation.adoptRaylib.bind(options.presentation)
  return createNativeFrameOwner(options.base, {
    playerSlot: options.playerSlot,
    seatEpoch: options.seatEpoch,
    engine: {
      native: {
        epoch: () => 1,
        adopt: (_epoch, layer, id, raw) => adopt(layer, id, raw),
      },
      readModel: (raw) => ({ actorId: readRaylibNativeAppearance(raw).objectId }),
      isModelError: (error) => error instanceof RaylibNativeAppearanceError,
      tokenPrefix: options.tokenPrefix,
    },
  })
}

export function createNativeFrameOwner<H extends NativeFrameBase>(
  base: H,
  options: {
    readonly engine: NativeFrameEngine
    readonly playerSlot: PlayerSlot
    readonly seatEpoch: number
  },
) {
  const { playerSlot, seatEpoch } = options
  const { native, readModel, isModelError, tokenPrefix } = options.engine
  if (!Number.isSafeInteger(seatEpoch) || seatEpoch < 1)
    throw new PresentationError('STATE_INVALID', 'A participação desta execução não confere.')
  const epoch = native.epoch.bind(native)
  const adopt = native.adopt.bind(native)
  const captures = new Map<string, Capture>()
  const actors = new Map<number, Capture>()
  let state: ParticipantState | null = null
  let ended = false
  let disposed = false
  let serial = 0

  function releaseInput(capture: Capture) {
    const controls = capture.controls,
      camera = capture.camera
    capture.controls = capture.camera = null
    try {
      controls?.()
    } finally {
      camera?.()
    }
  }
  function forget(capture: Capture, terminal: boolean) {
    captures.delete(capture.token)
    actors.delete(capture.actorId)
    const bound = capture.bound
    capture.bound = null
    try {
      releaseInput(capture)
    } finally {
      if (terminal) bound?.receipt.retire()
      else bound?.receipt.release()
    }
  }
  function currentEntity(bound: Bound) {
    const entity = state?.publicState.entities.find(
      (item) => item.entityId === bound.entity.entityId,
    )
    return (
      entity &&
      entity.generation === bound.entity.generation &&
      entity.definitionId === bound.entity.definitionId &&
      entity.ownerSlot === bound.entity.ownerSlot &&
      entity.playerBinding &&
      base.findBoundEntity(entity.entityId) === bound.handle &&
      base.counts().layer === bound.layer
    )
  }
  function liveCapture(token: string): Capture | null {
    const capture = captures.get(token)
    if (!capture) return null
    if ((!ended && capture.epoch !== epoch()) || (capture.bound && !currentEntity(capture.bound))) {
      forget(capture, true)
      return null
    }
    return capture
  }
  function endExecution() {
    if (ended) return
    ended = true
    const errors: unknown[] = []
    for (const capture of [...captures.values()]) {
      try {
        if (capture.bound) {
          try {
            releaseInput(capture)
          } finally {
            capture.bound.receipt.preserve()
          }
        } else forget(capture, false)
      } catch (error) {
        errors.push(error)
      }
    }
    if (errors.length)
      throw new AggregateError(errors, 'Não foi possível liberar os controles da execução.')
  }
  function retireAll() {
    const errors: unknown[] = []
    for (const capture of [...captures.values()]) {
      try {
        forget(capture, true)
      } catch (error) {
        errors.push(error)
      }
    }
    if (errors.length)
      throw new AggregateError(errors, 'Não foi possível liberar as referências da partida.')
  }
  const runtime: H = {
    ...base,
    validateState(next) {
      if (disposed) throw new PresentationError('DETACHED', 'Esta apresentação já terminou.')
      base.validateState(next)
      if (
        next.privateState.playerSlot !== playerSlot ||
        next.privateState.seatEpoch !== seatEpoch
      ) {
        try {
          endExecution()
        } finally {
          retireAll()
        }
        throw new PresentationError('STATE_INVALID', 'A confirmação pertence a outra participação.')
      }
      state = next
      for (const capture of [...captures.values()]) liveCapture(capture.token)
    },
    removeReplica(handle) {
      for (const capture of [...captures.values()])
        if (capture.bound?.handle === handle) forget(capture, true)
      base.removeReplica(handle)
    },
    restart() {
      try {
        endExecution()
      } finally {
        try {
          retireAll()
        } finally {
          base.restart()
        }
      }
    },
    clear() {
      try {
        endExecution()
      } finally {
        try {
          retireAll()
        } finally {
          state = null
          base.clear()
        }
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      try {
        endExecution()
      } finally {
        try {
          retireAll()
        } finally {
          state = null
          base.dispose()
        }
      }
    },
  }
  async function handle(
    command: TurtleNativeCommand,
    signal: AbortSignal,
  ): Promise<TurtleNativeResult> {
    if (ended || disposed || signal.aborted) return unavailable
    try {
      if (command.op === 'prepare') {
        if (!state) return unavailable
        const screen = epoch(),
          layer = base.counts().layer
        await base.flush()
        // This acknowledgement comes from a concrete renderer/adapter owner with the
        // recipient already validated. It is not inferred from document metadata.
        if (
          ended ||
          disposed ||
          signal.aborted ||
          epoch() !== screen ||
          base.counts().layer !== layer
        )
          return unavailable
        return done
      }
      if (command.op === 'capture') {
        for (const previous of [...captures.values()]) liveCapture(previous.token)
        const model = readModel(command.source)
        // Never recycle a token for a reused Python id or turn a capture into an implicit rebind.
        if (actors.has(model.actorId) || captures.size >= MULTIPLAYER_LIMITS_V1.maxEntities)
          return invalid
        const token = `${tokenPrefix}_${++serial}`
        const capture: Capture = {
          token,
          actorId: model.actorId,
          epoch: epoch(),
          source: command.source,
          bound: null,
          controls: null,
          camera: null,
        }
        captures.set(token, capture)
        actors.set(model.actorId, capture)
        return Object.freeze({ ok: true, token })
      }
      const capture = liveCapture(command.token)
      if (!capture) return invalid
      if (command.op === 'release') {
        forget(capture, false)
        return done
      }
      if (command.op === 'refresh') {
        const model = readModel(command.source)
        if (model.actorId !== capture.actorId) return invalid
        capture.bound?.receipt.replace(command.source)
        capture.source = command.source
        return done
      }
      if (command.op === 'bind-player') {
        if (capture.bound || !state) return invalid
        const matching = state.publicState.entities.filter(
          (item) => item.playerBinding && item.ownerSlot === command.player,
        )
        const entity = matching.length === 1 ? matching[0] : undefined
        if (
          !entity ||
          entity.entityId !== command.entityId ||
          entity.generation !== command.generation ||
          entity.definitionId !== command.definitionId
        )
          return invalid
        for (const other of captures.values())
          if (other.bound?.entity.entityId === entity.entityId) return invalid
        const local = base.findBoundEntity(entity.entityId)
        if (!local) return invalid
        await base.flush()
        // Neither cancellation, screen replacement, authoritative generation nor local generation
        // can cross the await. The same entity fields must still be the unique binding for slot.
        if (ended || disposed || signal.aborted) return unavailable
        if (liveCapture(command.token) !== capture || capture.bound) return invalid
        const current = state.publicState.entities.filter(
          (item) => item.playerBinding && item.ownerSlot === command.player,
        )
        if (
          current.length !== 1 ||
          current[0]?.entityId !== entity.entityId ||
          current[0].generation !== entity.generation ||
          current[0].definitionId !== entity.definitionId ||
          base.findBoundEntity(entity.entityId) !== local
        )
          return invalid
        const layer = base.counts().layer
        const receipt = adopt(capture.epoch, layer, local.localId, capture.source)
        capture.bound = { entity, handle: local, layer, receipt }
        return done
      }
      const bound = capture.bound
      if (!bound || bound.entity.ownerSlot !== playerSlot) return invalid
      if (command.op === 'use-controls') {
        const release = base.acquirePlayerControls(bound.handle)
        capture.controls?.()
        capture.controls = release
      } else {
        const release = base.followPlayer(bound.handle)
        capture.camera?.()
        capture.camera = release
      }
      return done
    } catch (error) {
      if (error instanceof PresentationError || isModelError(error)) return invalid
      throw error
    }
  }
  return Object.freeze({
    runtime,
    handle,
    endExecution,
    hasLiveBinding() {
      for (const capture of captures.values())
        if (capture.bound && currentEntity(capture.bound)) return true
      return false
    },
  })
}
