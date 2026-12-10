import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  type ConfirmedSnapshot,
  type KernelEffect,
  MULTIPLAYER_LIMITS_V1,
  type PlayerSlot,
  type SharedValue,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { captureMethod, sealBridgeRecord } from '../bridge/intrinsics'
import { captureBridgeCodec, captureBridgeContext } from '../bridge/protocol'
import { type EffectWatermarks, planConfirmedEffects } from '../prediction/effects'
import { PredictionError } from '../prediction/error'
import { confirmedProjection } from '../prediction/reconcile'

export type AuthoringEventKind =
  | 'started'
  | 'player-joined'
  | 'player-left'
  | 'shared-value'
  | 'objective'
export type AuthoringEvent =
  | { readonly kind: 'started'; readonly tick: number; readonly round: number }
  | KernelEffect
export const AUTHORING_HANDLER_LIMIT = 64

type Observer = {
  kind: AuthoringEventKind
  subjectId?: string
  listener(event: AuthoringEvent): void
}

export class AuthoringStateError extends Error {
  constructor(message = 'A partida desta execução não está disponível.') {
    super(message)
    this.name = 'AuthoringStateError'
  }
}

export interface ConfirmedAuthoringApi {
  myPlayer(): PlayerSlot
  playerCount(): number
  players(): PlayerSlot[]
  isConnected(slot: number): boolean
  currentPlayer(): PlayerSlot | null
  isMyTurn(): boolean
  sharedValue(fieldId: string): SharedValue
  teamScore(teamId: string): number
  roundResult(): Readonly<{
    round: number
    winner: PlayerSlot | null
    winnerSeatEpoch: number | null
  }> | null
  subscribe(
    kind: AuthoringEventKind,
    listener: (event: AuthoringEvent) => void,
    subjectId?: string,
  ): () => void
}

/** Only `api` may reach author code. The execution owner keeps admission/update/dispose. */
export async function createConfirmedAuthoringView(options: ConfirmedAuthoringViewOptions) {
  const signal = options.signal
  const view = prepareConfirmedAuthoringView(options)
  // Preserve the async factory's cancellation boundary even though preparation is now sync.
  await Promise.resolve()
  if (signal?.aborted) {
    view.dispose()
    throw new AuthoringStateError()
  }
  return view
}

export interface ConfirmedAuthoringViewOptions {
  readonly rules: unknown
  readonly context: unknown
  readonly initial: unknown
  readonly onError: (error: unknown) => void
  readonly signal?: AbortSignal
  /** Trusted execution owner only. Receives a separate validated projection before author events. */
  readonly onConfirmed?: (state: ConfirmedSnapshot) => void
}

const copyConfirmed = structuredClone

function snapshotMatchesContext(
  state: ConfirmedSnapshot,
  context: ReturnType<typeof captureBridgeContext>,
) {
  return (
    state.simulationId === context.simulationId &&
    state.rulesHash === context.rulesHash &&
    state.kernelHash === context.kernelHash &&
    state.privateState.playerSlot === context.playerSlot &&
    state.privateState.seatEpoch === context.seatEpoch
  )
}

/** Capture bounded recipient data only. This never admits a port or grants execution rights. */
export function captureConfirmedAuthoringState(input: {
  readonly rules: unknown
  readonly context: unknown
  readonly initial: unknown
}) {
  const checked = validateRules(input.rules)
  if (!checked.ok) throw new PredictionError('RULES_INVALID')
  const context = captureBridgeContext(input.context)
  const initial = confirmedProjection(input.initial, checked.value)
  if (
    !snapshotMatchesContext(initial, context) ||
    initial.processGeneration !== context.processGeneration
  )
    throw new PredictionError('PROTOCOL_MISMATCH')
  const effectCursor = planConfirmedEffects(
    initial.effects,
    context,
    { public: 0, own: 0 },
    initial.publicState.tick,
  ).next
  captureBridgeCodec(context, checked.value, 'sandbox')
  return sealBridgeRecord({ rules: checked.value, context, initial, effectCursor })
}

/** Captured state, digest and API are ready before any author script can run. */
export function prepareConfirmedAuthoringView(options: ConfirmedAuthoringViewOptions) {
  const captured = captureConfirmedAuthoringState(options)
  const { rules, context } = captured
  let current = captured.initial
  const onError = options.onError
  const signal = options.signal
  const onConfirmed = options.onConfirmed ? captureMethod(options.onConfirmed, undefined) : null
  if (typeof onError !== 'function') throw new AuthoringStateError()
  const identityMatches = (state: ConfirmedSnapshot) => snapshotMatchesContext(state, context)
  let cursor: EffectWatermarks = captured.effectCursor
  if (signal?.aborted) throw new AuthoringStateError()
  let disposed = false
  let started = false
  let processGeneration = current.processGeneration
  let observerId = 0
  const observers = new Map<number, Observer>()
  const pending: KernelEffect[] = []
  const publicFields = new Set(
    rules.globals.filter((field) => field.scope === 'public').map((field) => field.id),
  )
  const fieldValues = new Map(
    current.publicState.globals.map((field) => [field.fieldId, field.value]),
  )
  const objectiveTargets = new Map(rules.objectives.map((goal) => [goal.id, goal.target]))
  const completed = new Set(
    current.publicState.objectives.filter((goal) => goal.completed).map((goal) => goal.objectiveId),
  )
  let round = current.publicState.round
  function live() {
    if (disposed) throw new AuthoringStateError()
  }
  function dispose() {
    if (disposed) return
    disposed = true
    observers.clear()
    pending.length = 0
    fieldValues.clear()
    completed.clear()
    signal?.removeEventListener('abort', dispose)
  }
  function emit(event: AuthoringEvent) {
    const captured = [...observers.entries()]
    for (const [id, observer] of captured) {
      if (disposed) return
      if (
        !observers.has(id) ||
        observer.kind !== event.kind ||
        (observer.subjectId !== undefined &&
          (!('subjectId' in event) || observer.subjectId !== event.subjectId))
      )
        continue
      // One observer cannot mutate what a later observer receives.
      try {
        observer.listener(structuredClone(event))
      } catch (error) {
        try {
          onError(error)
        } catch {
          /* Executor error reporting must not replay an effect. */
        }
      }
    }
  }
  function deliver(effects: readonly KernelEffect[]) {
    for (const effect of effects) {
      if (disposed) return
      if (effect.kind === 'round' && typeof effect.value === 'number' && effect.value > round) {
        round = effect.value
        completed.clear()
      }
      if (effect.kind === 'player-joined' || effect.kind === 'player-left') emit(effect)
      if (
        effect.kind === 'shared-value' &&
        effect.recipient === null &&
        effect.entityId === null &&
        effect.subjectId !== null &&
        publicFields.has(effect.subjectId) &&
        effect.value !== null
      ) {
        const previous = fieldValues.get(effect.subjectId)
        fieldValues.set(effect.subjectId, effect.value)
        if (JSON.stringify(previous) !== JSON.stringify(effect.value)) emit(effect)
      }
      if (
        effect.kind === 'objective' &&
        effect.subjectId !== null &&
        typeof effect.value === 'number'
      ) {
        const target = objectiveTargets.get(effect.subjectId)
        if (target !== undefined && effect.value >= target && !completed.has(effect.subjectId)) {
          completed.add(effect.subjectId)
          emit(effect)
        }
      }
    }
  }
  const api: ConfirmedAuthoringApi = Object.freeze({
    myPlayer() {
      live()
      return context.playerSlot
    },
    playerCount() {
      live()
      return current.publicState.players.length
    },
    players() {
      live()
      return [...current.publicState.players]
    },
    isConnected(slot: number) {
      live()
      return current.publicState.players.some((player) => player === slot)
    },
    currentPlayer() {
      live()
      return current.publicState.currentPlayer
    },
    isMyTurn() {
      live()
      return (
        !current.publicState.finished && current.publicState.currentPlayer === context.playerSlot
      )
    },
    sharedValue(fieldId: string) {
      live()
      const field =
        publicFields.has(fieldId) &&
        current.publicState.globals.find((value) => value.fieldId === fieldId)
      if (!field)
        throw new AuthoringStateError('Esse valor compartilhado não está disponível na sua tela.')
      return structuredClone(field.value)
    },
    teamScore(teamId: string) {
      live()
      const team = current.publicState.teams.find((team) => team.teamId === teamId)
      if (!team) throw new AuthoringStateError('Essa equipe não está disponível na partida.')
      return team.score
    },
    roundResult() {
      live()
      const state = current.publicState
      return state.finished
        ? Object.freeze({
            round: state.round,
            winner: state.winner,
            winnerSeatEpoch: state.winnerSeatEpoch,
          })
        : null
    },
    subscribe(
      kind: AuthoringEventKind,
      listener: (event: AuthoringEvent) => void,
      subjectId?: string,
    ) {
      live()
      if (
        !['started', 'player-joined', 'player-left', 'shared-value', 'objective'].includes(kind) ||
        typeof listener !== 'function' ||
        observers.size >= AUTHORING_HANDLER_LIMIT ||
        (subjectId !== undefined &&
          (kind === 'shared-value'
            ? !publicFields.has(subjectId)
            : kind === 'objective'
              ? !objectiveTargets.has(subjectId)
              : true))
      )
        throw new AuthoringStateError('Confira o evento que você quer acompanhar na partida.')
      const id = ++observerId
      observers.set(id, { kind, listener, ...(subjectId === undefined ? {} : { subjectId }) })
      return () => {
        observers.delete(id)
      }
    },
  })
  signal?.addEventListener('abort', dispose, { once: true })
  try {
    onConfirmed?.(copyConfirmed(current))
  } catch (error) {
    dispose()
    throw error
  }
  return sealBridgeRecord({
    api,
    start() {
      live()
      if (started) return
      started = true
      emit({ kind: 'started', tick: current.publicState.tick, round: current.publicState.round })
      const effects = pending.splice(0)
      deliver(effects)
    },
    accept(input: unknown) {
      if (disposed) return false
      const next = confirmedProjection(input, rules)
      if (!identityMatches(next)) throw new PredictionError('PROTOCOL_MISMATCH')
      if (next.processGeneration < processGeneration) return false
      if (
        next.processGeneration > processGeneration &&
        (next.publicState.tick < current.publicState.tick ||
          next.publicState.revision < current.publicState.revision)
      )
        throw new PredictionError('PROTOCOL_MISMATCH')
      if (
        next.publicState.tick < current.publicState.tick ||
        next.publicState.revision < current.publicState.revision
      )
        return false
      if (
        next.publicState.tick === current.publicState.tick &&
        next.publicState.revision === current.publicState.revision &&
        (canonicalJson(next.publicState) !== canonicalJson(current.publicState) ||
          canonicalJson(next.privateState) !== canonicalJson(current.privateState))
      )
        throw new PredictionError('PROTOCOL_MISMATCH')
      const planned = planConfirmedEffects(next.effects, context, cursor, next.publicState.tick)
      if (
        !started &&
        pending.length + planned.pending.length > MULTIPLAYER_LIMITS_V1.maxEffectsPerTick
      )
        throw new AuthoringStateError('A partida precisa ser aberta novamente para continuar.')
      processGeneration = next.processGeneration
      current = next
      cursor = planned.next
      // Retire obsolete native references before an author callback can use the new state.
      // The presentation never receives the object retained by queries and effect admission.
      try {
        onConfirmed?.(copyConfirmed(current))
      } catch (error) {
        dispose()
        throw error
      }
      const effects = planned.pending.map((entry) => entry.effect)
      if (started) deliver(effects)
      else pending.push(...effects)
      return true
    },
    dispose,
  })
}
