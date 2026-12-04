/** Shared reconciliation for engine presentation. Physics and authorization stay in the kernel. */
import type { EngineId, PlayerInput, PlayerSlot } from '@sistemazero/core/multiplayer'
import {
  type EffectWatermarks,
  PredictionError,
  planConfirmedEffects,
} from '@sistemazero/multiplayer-client/effects'
import {
  type Adapter,
  type AdapterPresentationDescriptor,
  authorizedView,
  type ConfirmedEffect,
  decodeParticipantState,
  decodePredictionRender,
  type EngineRuntimeBridge,
  type LocalAdapterContext,
  type LocalEntityHandle,
  type ParticipantState,
  PresentationError,
  readParticipantState,
  type Unsubscribe,
} from '../adapter-runtime-contract'

export interface MovementLayout {
  readonly action: string
  /** Continuous axes come first; the remaining values are one-tick buttons. */
  readonly axes: number
}

interface Bound {
  readonly generation: number
  readonly handle: LocalEntityHandle
}

export interface PreparedReplicaAdapter extends Adapter {
  /** Execution owner only: installed synchronously before classic author scripts. */
  prepare(context: LocalAdapterContext): void
  /** Same parser and reconciliation as the byte boundary, without a JSON author hook. */
  applyParticipant(state: ParticipantState, effects: readonly ConfirmedEffect[]): void
}

/** The caller supplies the real engine bridge, units and compiled input layout. */
export function createReplicaAdapter<E extends EngineId>(
  runtime: EngineRuntimeBridge<E>,
  descriptor: AdapterPresentationDescriptor,
  controls: (rules: unknown) => MovementLayout | null,
): PreparedReplicaAdapter {
  let attached = false
  let slot: PlayerSlot = 1
  let definitions = new Map<string, number>()
  const bound = new Map<number, Bound>()
  let effectCursor: EffectWatermarks = { public: 0, own: 0 }
  let effectEpoch: number | null = null
  let last: ParticipantState | null = null
  let queued: PlayerInput[] = []
  let movement: MovementLayout | null = null
  let continuous: PlayerInput | null = null
  let pulse: PlayerInput | null = null
  let seq = 0
  let subscriptions: Unsubscribe[] = []

  function ensureAttached() {
    if (!attached) throw new PresentationError('DETACHED', 'O adaptador não está ligado.')
  }

  function release() {
    // Mark detached before callbacks: an unsubscribe may synchronously notify the bridge.
    attached = false
    const pending = subscriptions
    subscriptions = []
    queued = []
    continuous = null
    pulse = null
    const errors: unknown[] = []
    for (const unsubscribe of pending) {
      try {
        unsubscribe()
      } catch (error) {
        errors.push(error)
      }
    }
    if (errors.length) throw new AggregateError(errors, 'Falha ao desligar as assinaturas.')
  }

  function reconcile(state: ParticipantState) {
    const generations = new Map(
      state.publicState.entities
        .filter((entity) => definitions.has(entity.definitionId))
        .map((entity) => [entity.entityId, entity.generation] as const),
    )
    // Retire obsolete replicas first: two valid snapshots must not require double capacity.
    for (const [entityId, current] of bound) {
      if (generations.get(entityId) === current.generation) continue
      if (runtime.findBoundEntity(entityId) === current.handle)
        runtime.removeReplica(current.handle)
      bound.delete(entityId)
    }
    for (const entity of state.publicState.entities) {
      if (!definitions.has(entity.definitionId)) continue
      const view = authorizedView(entity, state, definitions)
      const current = bound.get(entity.entityId)
      // clear/restart can invalidate local handles while the authoritative entity survives.
      const actual = runtime.findBoundEntity(entity.entityId)
      if (current && current.generation === entity.generation && actual === current.handle) {
        runtime.applyReplica(current.handle, view)
        continue
      }
      if (actual) runtime.removeReplica(actual)
      bound.set(entity.entityId, {
        generation: entity.generation,
        handle: runtime.createReplica(view),
      })
    }
  }

  function onInput(input: PlayerInput) {
    if (!attached) return
    if (!movement || input.action !== movement.action) {
      queued.push(input)
      return
    }
    const axes = movement.axes
    continuous = {
      ...input,
      values: input.values.map((value, index) => (index < axes ? value : 0)),
    }
    if (input.values.slice(0, axes).some((value) => value !== 0)) pulse = continuous
    const index = queued.findIndex((pending) => pending.action === input.action)
    const previous = queued[index]
    // A jump is an edge: another direction/release in this tick must not erase it.
    const next = {
      ...input,
      values: input.values.map((value, i) =>
        i < axes ? value : value === 1 || previous?.values[i] === 1 ? 1 : 0,
      ),
    }
    if (index >= 0) queued[index] = next
    else queued.push(next)
  }

  function onLifecycle(event: 'stop' | 'restart' | 'dispose') {
    if (event === 'stop') {
      pulse = null
      // Pausing cancels commands that have not been dispatched, including discrete actions.
      queued = []
      if (continuous) {
        continuous = { ...continuous, values: continuous.values.map(() => 0) }
        queued.push(continuous)
      }
      return
    }
    bound.clear()
    if (event === 'restart' && last) reconcile(last)
    if (event === 'dispose') {
      effectCursor = { public: 0, own: 0 }
      effectEpoch = null
      last = null
      release()
    }
  }

  function prepare(context: LocalAdapterContext) {
    if (attached) throw new PresentationError('DETACHED', 'O adaptador já está ligado.')
    if (runtime.engineId !== descriptor.engineId)
      throw new PresentationError('ENGINE_MISMATCH', 'Descritor de outro motor.')
    const rules = context.rules as { dimension?: unknown; entities?: { id?: unknown }[] }
    if (rules?.dimension !== descriptor.dimension || !Array.isArray(rules.entities))
      throw new PresentationError('ENGINE_MISMATCH', 'Regras de outra dimensão.')
    definitions = new Map(
      rules.entities.flatMap((entity, index) =>
        typeof entity.id === 'string' ? [[entity.id, index] as const] : [],
      ),
    )
    slot = context.playerSlot
    movement = controls(context.rules)
    attached = true
    try {
      subscriptions.push(runtime.subscribeInput(onInput))
      subscriptions.push(runtime.subscribeLifecycle(onLifecycle))
    } catch (error) {
      try {
        release()
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], 'Falha ao ligar e limpar o adaptador.')
      }
      throw error
    }
  }

  function applyParticipant(state: ParticipantState, effects: readonly ConfirmedEffect[]) {
    ensureAttached()
    const decoded = readParticipantState(state)
    if (decoded.privateState.playerSlot !== slot)
      throw new PresentationError('STATE_INVALID', 'Estado de outra participação.')
    runtime.validateState?.(decoded)
    const cursor =
      effectEpoch === decoded.privateState.seatEpoch
        ? effectCursor
        : { public: effectCursor.public, own: 0 }
    let planned: ReturnType<typeof planConfirmedEffects>
    try {
      planned = planConfirmedEffects(
        effects,
        decoded.privateState,
        cursor,
        decoded.publicState.tick,
      )
    } catch (error) {
      if (!(error instanceof PredictionError)) throw error
      const invalid = new PresentationError(
        'STATE_INVALID',
        'Os efeitos desta partida são inválidos.',
      )
      invalid.cause = error
      throw invalid
    }
    last = decoded
    reconcile(decoded)
    effectEpoch = decoded.privateState.seatEpoch
    effectCursor = cursor
    for (const { effect, channel, serial } of planned.pending) {
      runtime.presentEffect(effect)
      effectCursor = { ...effectCursor, [channel]: serial }
    }
  }

  return {
    engineId: runtime.engineId,
    descriptor,
    prepare,
    async attach(context) {
      prepare(context)
    },
    collectInput(tick) {
      ensureAttached()
      const pending = queued
      queued = []
      const index = pending.findIndex((input) => input.action === movement?.action)
      const latest = pending[index]
      const savedPulse = pulse
      const axes = movement?.axes ?? 0
      if (
        latest &&
        savedPulse &&
        movement &&
        latest.values.slice(0, movement.axes).every((v) => v === 0)
      )
        pending[index] = {
          ...latest,
          values: latest.values.map((value, i) => (i < axes ? (savedPulse.values[i] ?? 0) : value)),
        }
      else if (continuous && index < 0) pending.push(continuous)
      pulse = null
      return pending.map((input) => ({ ...input, seq: ++seq, tick }))
    },
    applyParticipant,
    applyConfirmed(state, effects) {
      applyParticipant(decodeParticipantState(state), effects)
    },
    applyPredicted(render) {
      ensureAttached()
      if (!last) return
      const decoded = decodePredictionRender(render)
      const byId = new Map(last.publicState.entities.map((entity) => [entity.entityId, entity]))
      for (const predicted of decoded.entities) {
        const entity = byId.get(predicted.entityId)
        const current = bound.get(predicted.entityId)
        if (!entity || !current || current.generation !== predicted.generation) continue
        runtime.applyReplica(current.handle, {
          ...authorizedView(entity, last, definitions),
          position: [...predicted.position],
          rotation: [...predicted.rotation],
        })
      }
    },
    detach() {
      if (!attached) return
      const errors: unknown[] = []
      for (const [entityId, current] of bound) {
        try {
          if (runtime.findBoundEntity(entityId) === current.handle)
            runtime.removeReplica(current.handle)
        } catch (error) {
          errors.push(error)
        }
      }
      bound.clear()
      effectCursor = { public: 0, own: 0 }
      effectEpoch = null
      last = null
      try {
        release()
      } catch (error) {
        errors.push(error)
      }
      if (errors.length) throw new AggregateError(errors, 'Falha ao remover as réplicas.')
    },
  }
}
