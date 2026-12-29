import {
  type KernelEffect,
  MULTIPLAYER_LIMITS_V1 as limits,
  type PlayerSlot,
} from '@sistemazero/core/multiplayer'
import { PredictionError } from './error'

export { PredictionError } from './error'

export interface EffectWatermarks {
  readonly public: number
  readonly own: number
}

/** Serials are monotonic for the simulation and each seat epoch, not a bounded ID cache. */
export function effectSerial(
  effect: KernelEffect,
  slot: number,
  epoch: number,
): { channel: 'public' | 'own'; serial: number } {
  if (
    !Number.isInteger(effect.tick) ||
    effect.tick < 0 ||
    effect.tick > limits.maxUint32 ||
    (effect.recipient === null
      ? effect.seatEpoch !== null
      : effect.recipient !== slot || effect.seatEpoch !== epoch)
  )
    throw new PredictionError('PROTOCOL_MISMATCH')
  const expression =
    effect.recipient === null
      ? /^(\d+):public:(\d+)$/
      : new RegExp(`^(\\d+):p${slot}\\.${epoch}:(\\d+)$`)
  const match = expression.exec(effect.effectId)
  const serial = Number(match?.[2])
  if (
    !match ||
    Number(match[1]) !== effect.tick ||
    !Number.isSafeInteger(serial) ||
    serial < 1 ||
    serial > limits.maxUint32
  )
    throw new PredictionError('PROTOCOL_MISMATCH')
  return { channel: effect.recipient === null ? 'public' : 'own', serial }
}

/**
 * Plan a batch from a schema-validated recipient projection, without mutating its cursor.
 * The caller commits only after its own operation succeeds. This does not grant authority.
 */
export function planConfirmedEffects(
  effects: readonly KernelEffect[],
  own: { readonly playerSlot: PlayerSlot; readonly seatEpoch: number },
  cursor: EffectWatermarks,
  confirmedTick: number,
) {
  if (effects.length > limits.maxEffectsPerTick)
    throw new PredictionError('RUNTIME_BUDGET_EXCEEDED')
  const next = { ...cursor }
  const seen = new Map<string, string>()
  const ordered = effects
    .map((effect) => {
      if (effect.tick > confirmedTick) throw new PredictionError('PROTOCOL_MISMATCH')
      return { effect, ...effectSerial(effect, own.playerSlot, own.seatEpoch) }
    })
    .sort(
      (a, b) =>
        a.effect.tick - b.effect.tick ||
        (a.channel === b.channel ? 0 : a.channel === 'public' ? -1 : 1) ||
        a.serial - b.serial,
    )
  const pending: typeof ordered = []
  for (const entry of ordered) {
    const { effect, channel, serial } = entry
    const encoded = JSON.stringify(effect)
    const previous = seen.get(effect.effectId)
    if (previous !== undefined && previous !== encoded)
      throw new PredictionError('PROTOCOL_MISMATCH')
    seen.set(effect.effectId, encoded)
    if (serial > next[channel]) {
      next[channel] = serial
      pending.push(entry)
    }
  }
  return { next, pending }
}
