import {
  type ConfirmedSnapshot,
  type PlayerSlot,
  parseConfirmedSnapshotShape,
  parsePrivateStateShape,
} from '@sistemazero/core/multiplayer'
import { SimulationError } from '@sistemazero/multiplayer-sim/session'
import type { RoomKernelStep } from '../../domain/ports/room-kernel.port'

export interface RecipientContext {
  simulationId: string
  processGeneration: number
  kernelHash: string
  rulesHash: string
}

const decoder = new TextDecoder('utf-8', { fatal: true })

/**
 * A projeção de um tick para cada vaga (MP-58), com o mesmo resultado de `createRecipientSnapshot`
 * (o limite confiável do `multiplayer-sim`) para cada uma, mas sem conferir o estado público quatro
 * vezes por tick. Antes, cada destinatário relia o estado público do JSON, conferia o formato e
 * depois conferia o retrato inteiro de novo: quase dois terços do tempo da sala no processo do
 * serviço ia nisso (medição da MP-58). Aqui:
 *
 * 1. UM retrato de prova (estado público, o privado do primeiro destinatário, TODOS os efeitos e
 *    resultados do tick) passa pelo validador gerado: confere o público, os efeitos e os resultados
 *    de uma vez e devolve a cópia profunda conferida;
 * 2. cada destinatário confere só o próprio estado privado (vaga, época, tick e revisão iguais aos
 *    do público) e recebe os efeitos e resultados dele, filtrados dos já conferidos.
 *
 * O frame autoritativo nunca entra (a entrada é o resultado do passo sem ele). Divergência na vaga
 * ou na época é `STALE_GENERATION`; formato errado é `PROTOCOL_MISMATCH`, como no limite original.
 */
export function projectRecipients(
  result: RoomKernelStep,
  context: RecipientContext,
  recipients: readonly { slot: PlayerSlot; seatEpoch: number }[],
): Map<PlayerSlot, ConfirmedSnapshot> {
  const projected = new Map<PlayerSlot, ConfirmedSnapshot>()
  if (!recipients.length) return projected
  const privates = recipients.map(({ slot, seatEpoch }) => {
    const bytes = result.privateStates.get(slot)
    if (!bytes) throw new SimulationError('STALE_GENERATION')
    const own = parsePrivateStateShape(JSON.parse(decoder.decode(bytes)))
    if (!own.ok) throw new SimulationError('STALE_GENERATION')
    if (own.value.seatEpoch !== seatEpoch || own.value.playerSlot !== slot)
      throw new SimulationError('STALE_GENERATION')
    return own.value
  })
  const probe = parseConfirmedSnapshotShape({
    version: 1,
    ...context,
    publicState: JSON.parse(decoder.decode(result.publicState)),
    privateState: privates[0],
    effects: result.effects,
    outcomes: result.outcomes,
  })
  if (!probe.ok) {
    // O público ou o privado fora de forma é a mesma recusa de vaga do limite original; efeitos
    // ou resultados fora de forma são protocolo.
    const path = probe.issue.path
    if (path.startsWith('$.effects') || path.startsWith('$.outcomes'))
      throw new SimulationError('PROTOCOL_MISMATCH')
    throw new SimulationError('STALE_GENERATION')
  }
  const { publicState, effects, outcomes } = probe.value
  recipients.forEach(({ slot, seatEpoch }, index) => {
    const own = privates[index]!
    if (own.tick !== publicState.tick || own.revision !== publicState.revision)
      throw new SimulationError('STALE_GENERATION')
    projected.set(slot, {
      version: 1,
      simulationId: context.simulationId,
      processGeneration: context.processGeneration,
      kernelHash: context.kernelHash,
      rulesHash: context.rulesHash,
      publicState,
      privateState: index === 0 ? probe.value.privateState : own,
      effects: effects.filter(
        (effect) =>
          effect.recipient === null ||
          (effect.recipient === slot && effect.seatEpoch === seatEpoch),
      ),
      outcomes: outcomes.filter(
        (outcome) => outcome.playerSlot === slot && outcome.seatEpoch === seatEpoch,
      ),
    })
  })
  return projected
}
