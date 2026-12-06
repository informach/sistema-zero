import { type LiveCohort, liveDeliveryModeOf, liveDeliveryUsesMedia } from '@sistemazero/core/live'

/**
 * Encontro presencial (decisão preservada 1 da proposta Família): sem transmissão, câmera,
 * microfone nem gravação. A régua é a do Core (`liveDeliveryUsesMedia`); turma antiga sem o campo
 * (ou sala sem a turma lida) é online. A tela só esconde: quem recusa é o Members.
 */
export function liveRoomIsOnsite(room: {
  cohort?: Pick<LiveCohort, 'deliveryMode'> | null
}): boolean {
  return !liveDeliveryUsesMedia(liveDeliveryModeOf(room.cohort ?? {}))
}
