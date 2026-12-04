import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  type ConfirmedSnapshot,
  MULTIPLAYER_LIMITS_V1 as limits,
  parseConfirmedSnapshotShape,
  type RulesArtifact,
} from '@sistemazero/core/multiplayer'
import { PredictionError } from '../prediction/error'
import { confirmedProjection } from '../prediction/reconcile'

const encoder = new TextEncoder()
function union<T>(older: readonly T[], newer: readonly T[], identity: (entry: T) => string) {
  const entries = new Map<string, T>()
  for (const entry of [...older, ...newer]) {
    const key = identity(entry),
      previous = entries.get(key)
    if (previous !== undefined && canonicalJson(previous) !== canonicalJson(entry))
      throw new PredictionError('PROTOCOL_MISMATCH')
    entries.set(key, entry)
  }
  return [...entries.values()]
}

function bounded(candidate: ConfirmedSnapshot): ConfirmedSnapshot {
  const parsed = parseConfirmedSnapshotShape(candidate)
  if (
    !parsed.ok ||
    encoder.encode(JSON.stringify(parsed.value)).byteLength > limits.maxCheckpointBytes
  )
    throw new PredictionError('PROTOCOL_MISMATCH')
  return parsed.value
}

/** Recipient data only. The caller pins hashes/admission; this function never grants authority.
 * Poses may be replaced, irreversible effects/outcomes may not be lost. `null` opens a batch. */
export function coalesceConfirmedSnapshots(
  older: unknown,
  newer: unknown,
  rules: RulesArtifact,
): ConfirmedSnapshot {
  const next = confirmedProjection(newer, rules)
  if (older === null) return bounded(next)
  const previous = confirmedProjection(older, rules)
  if (
    previous.simulationId !== next.simulationId ||
    previous.processGeneration !== next.processGeneration ||
    previous.rulesHash !== next.rulesHash ||
    previous.kernelHash !== next.kernelHash ||
    previous.privateState.playerSlot !== next.privateState.playerSlot ||
    previous.privateState.seatEpoch !== next.privateState.seatEpoch ||
    next.publicState.tick < previous.publicState.tick ||
    next.publicState.revision < previous.publicState.revision ||
    (next.publicState.tick === previous.publicState.tick &&
      next.publicState.revision === previous.publicState.revision &&
      (canonicalJson(previous.publicState) !== canonicalJson(next.publicState) ||
        canonicalJson(previous.privateState) !== canonicalJson(next.privateState)))
  )
    throw new PredictionError('PROTOCOL_MISMATCH')
  const combined = {
    ...next,
    effects: union(previous.effects, next.effects, (effect) => effect.effectId),
    outcomes: union(
      previous.outcomes,
      next.outcomes,
      (outcome) =>
        `${outcome.playerSlot}.${outcome.seatEpoch}:${outcome.seq}:${outcome.cursor}:${outcome.operationId}`,
    ),
  }
  return bounded(combined)
}
