import 'server-only'
import type { AdultJourneyPolicy } from '@sistemazero/core/journey'
import { gatewayFetch } from './gateway'
export interface AdultJourneyPolicyRecord {
  version: number
  policy: AdultJourneyPolicy
  /**
   * Jornada única (J6): o impacto de uma publicação nos adultos (quantos têm algo na Jornada) e se
   * o currículo adulto já cita os cursos canônicos. Ausente em Members antigo.
   */
  audience?: { adultsWithJourney: number; canonical: boolean }
}
export function getAdultJourneyPolicy() {
  return gatewayFetch<AdultJourneyPolicyRecord>('/members/admin/journey/adult')
}
export function saveAdultJourneyPolicy(body: unknown) {
  return gatewayFetch<AdultJourneyPolicyRecord>('/members/admin/journey/adult', {
    method: 'PUT',
    body,
  })
}
