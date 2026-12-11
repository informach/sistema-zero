import type {
  FamilyRenewalFactsRequest,
  FamilyRenewalFactsResponse,
} from '@sistemazero/core/commerce/family-renewal'
import { DomainError } from '../shared/errors'

export interface FamilyRenewalFactsReader {
  read(consumerId: string, input: FamilyRenewalFactsRequest): Promise<FamilyRenewalFactsResponse>
}
export class FamilyRenewalFactsUnavailableError extends DomainError {
  readonly code = 'FAMILY_RENEWAL_FACTS_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a renovação do contrato familiar.')
  }
}
