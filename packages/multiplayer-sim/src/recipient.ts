import {
  type ConfirmedSnapshot,
  type PlayerSlot,
  parseConfirmedSnapshotShape,
  parsePrivateStateShape,
  parsePublicStateShape,
} from '@sistemazero/core/multiplayer'
import { SimulationError, type SimulationStepResult } from './session'
/** Trusted broker boundary. Never send SimulationStepResult or an authoritative checkpoint to a client. */
export function createRecipientSnapshot(
  result: SimulationStepResult,
  context: {
    simulationId: string
    processGeneration: number
    kernelHash: string
    rulesHash: string
    playerSlot: PlayerSlot
    seatEpoch: number
  },
): ConfirmedSnapshot {
  const bytes = result.privateStates.get(context.playerSlot)
  if (!bytes) throw new SimulationError('STALE_GENERATION')
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const pub = parsePublicStateShape(JSON.parse(decoder.decode(result.publicState)))
  const own = parsePrivateStateShape(JSON.parse(decoder.decode(bytes)))
  if (
    !pub.ok ||
    !own.ok ||
    own.value.seatEpoch !== context.seatEpoch ||
    own.value.playerSlot !== context.playerSlot ||
    own.value.tick !== pub.value.tick ||
    own.value.revision !== pub.value.revision
  )
    throw new SimulationError('STALE_GENERATION')
  const value = parseConfirmedSnapshotShape({
    version: 1,
    simulationId: context.simulationId,
    processGeneration: context.processGeneration,
    kernelHash: context.kernelHash,
    rulesHash: context.rulesHash,
    publicState: pub.value,
    privateState: own.value,
    effects: result.effects.filter(
      (e) =>
        e.recipient === null ||
        (e.recipient === context.playerSlot && e.seatEpoch === context.seatEpoch),
    ),
    outcomes: result.outcomes.filter(
      (o) => o.playerSlot === context.playerSlot && o.seatEpoch === context.seatEpoch,
    ),
  })
  if (!value.ok) throw new SimulationError('PROTOCOL_MISMATCH')
  return value.value
}
