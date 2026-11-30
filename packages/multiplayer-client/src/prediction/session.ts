import {
  type ConfirmedSnapshot,
  type KernelEffect,
  type KernelInput,
  MULTIPLAYER_LIMITS_V1 as limits,
  type PlayerSlot,
  type PredictionRender,
  type PublicState,
  parsePredictionFrameShape,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createPublicPrediction } from '@sistemazero/multiplayer-sim/prediction'
import { PredictionError } from './error'
import { HISTORY_TICKS, PredictionHistory } from './history'
import { interpolate } from './interpolate'
import { confirmedProjection, effectSerial } from './reconcile'

export { PredictionError } from './error'

export interface PredictionConfig {
  rules: unknown
  kernelBytes: Uint8Array
  kernelHash: string
  simulationId: string
  playerSlot: PlayerSlot
  seatEpoch: number
  initial: unknown
}
export interface PredictionSession {
  readonly nextInputTick: number
  readonly confirmedState: PublicState
  readonly predictedTick: number
  readonly historySize: number
  readonly needsResync: boolean
  queueInput(input: KernelInput): void
  advanceTo(tick: number): void
  acceptConfirmed(snapshot: unknown): void
  sampleRender(alpha: number): Uint8Array
  drainConfirmedEffects(): KernelEffect[]
  dispose(): void
}
const encoder = new TextEncoder()
function render(state: PublicState): PredictionRender {
  return {
    version: 1,
    tick: state.tick,
    entities: state.entities.map(
      ({ entityId, generation, transformEpoch, position, rotation }) => ({
        entityId,
        generation,
        transformEpoch,
        position,
        rotation,
      }),
    ),
  }
}
export async function createPredictionSession(
  config: PredictionConfig,
): Promise<PredictionSession> {
  const rules = validateRules(config.rules)
  if (!rules.ok) throw new PredictionError('RULES_INVALID')
  // Capture owned copies before the first await. A caller cannot mutate identity mid-initialization.
  const identity = {
    kernelHash: config.kernelHash,
    simulationId: config.simulationId,
    playerSlot: config.playerSlot,
    seatEpoch: config.seatEpoch,
  }
  const first = confirmedProjection(config.initial, rules.value)
  const matches = (s: ConfirmedSnapshot, rulesHash: string) =>
    s.simulationId === identity.simulationId &&
    s.kernelHash === identity.kernelHash &&
    s.rulesHash === rulesHash &&
    s.privateState.playerSlot === identity.playerSlot &&
    s.privateState.seatEpoch === identity.seatEpoch
  const driver = await createPublicPrediction({
    rules: rules.value,
    kernelBytes: config.kernelBytes,
    kernelHash: identity.kernelHash,
    playerSlot: identity.playerSlot,
    seatEpoch: identity.seatEpoch,
    snapshot: first.publicState,
  })
  if (!matches(first, driver.rulesHash)) {
    driver.dispose()
    throw new PredictionError('PROTOCOL_MISMATCH')
  }
  let confirmed = first,
    current = render(first.publicState),
    previous = structuredClone(current)
  let oldConfirmed = current,
    disposed = false,
    resync = false
  let lastSeq = first.privateState.lastInputSeq ?? -1
  let sampledTick = first.publicState.tick
  let processFence = first.processGeneration
  let effects: KernelEffect[] = [],
    serials = { public: 0, own: 0 }
  const history = new PredictionHistory()
  const live = () => {
    if (disposed) throw new PredictionError('RULES_INVALID')
  }
  const enqueueEffects = (s: ConfirmedSnapshot) => {
    const next = { ...serials },
      pending: KernelEffect[] = []
    const seen = new Map<string, string>()
    const ordered = s.effects
      .map((effect) => ({
        effect,
        ...effectSerial(effect, identity.playerSlot, identity.seatEpoch),
      }))
      .sort(
        (a, b) =>
          a.effect.tick - b.effect.tick ||
          (a.channel === b.channel ? 0 : a.channel === 'public' ? -1 : 1) ||
          a.serial - b.serial,
      )
    for (const { effect: e, ...key } of ordered) {
      const encoded = JSON.stringify(e),
        earlier = seen.get(e.effectId)
      if (earlier !== undefined && earlier !== encoded)
        throw new PredictionError('PROTOCOL_MISMATCH')
      seen.set(e.effectId, encoded)
      if (key.serial > next[key.channel]) {
        next[key.channel] = key.serial
        pending.push(e)
      }
    }
    if (effects.length + pending.length > limits.maxEffectsPerTick)
      throw new PredictionError('RUNTIME_BUDGET_EXCEEDED')
    return { next, pending }
  }
  let initialEffects: ReturnType<typeof enqueueEffects>
  try {
    initialEffects = enqueueEffects(first)
  } catch (error) {
    driver.dispose()
    throw error
  }
  serials = initialEffects.next
  effects = initialEffects.pending
  const advance = (tick: number, input: KernelInput | null) => {
    previous = current
    const simulationTick = current.tick + 1
    current = driver.step({
      tick: simulationTick,
      input: input ? { ...input, tick: simulationTick } : null,
    })
    history.append({ tick, input })
    sampledTick = tick
  }
  return {
    get nextInputTick() {
      return sampledTick + 1
    },
    get confirmedState() {
      return structuredClone(confirmed.publicState)
    },
    get predictedTick() {
      return current.tick
    },
    get historySize() {
      return history.size
    },
    get needsResync() {
      return resync
    },
    queueInput(input) {
      live()
      const parsed = parsePredictionFrameShape({ tick: sampledTick + 1, input })
      if (!parsed.ok || !parsed.value.input) throw new PredictionError('RULES_INVALID')
      const safe = parsed.value.input
      if (
        safe.playerSlot !== identity.playerSlot ||
        safe.seatEpoch !== identity.seatEpoch ||
        safe.seq <= lastSeq ||
        safe.tick !== sampledTick + 1
      )
        throw new PredictionError('RULES_INVALID')
      if (resync || history.size === HISTORY_TICKS) {
        resync = true
        throw new PredictionError('PREDICTION_RESYNC_REQUIRED')
      }
      advance(safe.tick, safe)
      lastSeq = safe.seq
    },
    advanceTo(tick) {
      live()
      if (!Number.isInteger(tick) || tick < sampledTick || tick > limits.maxUint32)
        throw new PredictionError('RULES_INVALID')
      if (resync || tick - sampledTick + history.size > HISTORY_TICKS) {
        resync = true
        throw new PredictionError('PREDICTION_RESYNC_REQUIRED')
      }
      while (sampledTick < tick) advance(sampledTick + 1, null)
    },
    acceptConfirmed(input) {
      live()
      const next = confirmedProjection(input, rules.value)
      if (!matches(next, driver.rulesHash)) throw new PredictionError('PROTOCOL_MISMATCH')
      if (next.processGeneration < processFence) return
      if (next.processGeneration > processFence) {
        processFence = next.processGeneration
        if (next.publicState.tick < confirmed.publicState.tick) {
          resync = true
          throw new PredictionError('PROTOCOL_MISMATCH')
        }
      }
      if (next.publicState.tick <= confirmed.publicState.tick) return
      const ack = next.privateState.lastInputSeq,
        oldAck = confirmed.privateState.lastInputSeq
      if (oldAck !== null && (ack === null || ack < oldAck))
        throw new PredictionError('PROTOCOL_MISMATCH')
      const rebasing = resync || history.expiredAt(next.publicState.tick)
      const beforeCorrection = current
      const replay = rebasing
        ? { frames: [], retained: [] }
        : history.replay(next.publicState.tick, ack)
      if (next.publicState.tick + replay.frames.length > limits.maxUint32)
        throw new PredictionError('PROTOCOL_MISMATCH')
      const queued = enqueueEffects(next)
      let predicted = driver.accept(next.publicState)
      for (const frame of replay.frames) predicted = driver.step(frame)
      oldConfirmed = render(confirmed.publicState)
      confirmed = next
      current = predicted
      previous = rebasing ? structuredClone(current) : beforeCorrection
      history.replace(replay.retained)
      sampledTick = Math.max(sampledTick, next.publicState.tick)
      resync = false
      lastSeq = Math.max(lastSeq, ack ?? -1)
      serials = queued.next
      effects.push(...queued.pending)
    },
    sampleRender(alpha) {
      live()
      const predicted = interpolate(previous, current, alpha)
      const remote = interpolate(oldConfirmed, render(confirmed.publicState), alpha)
      const own = new Set(
        confirmed.publicState.entities
          .filter((e) => e.ownerSlot === identity.playerSlot)
          .map((e) => e.entityId),
      )
      const local = new Map(
        predicted.entities.filter((e) => own.has(e.entityId)).map((e) => [e.entityId, e]),
      )
      return encoder.encode(
        JSON.stringify({
          ...predicted,
          entities: remote.entities.map((e) => local.get(e.entityId) ?? e),
        }),
      )
    },
    drainConfirmedEffects() {
      live()
      const drained = effects
      effects = []
      return structuredClone(drained)
    },
    dispose() {
      if (disposed) return
      disposed = true
      history.clear()
      effects = []
      driver.dispose()
    },
  }
}
