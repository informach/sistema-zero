import type {
  FamilyPauseFundingRequest,
  FamilyPauseFundingResponse,
} from '@sistemazero/core/family-commerce/pause-return'
import { DomainError } from '../shared/errors'

export interface FamilyFundingFactsReader {
  read(input: FamilyPauseFundingRequest): Promise<FamilyPauseFundingResponse>
}

export class FamilyPauseFactsUnavailableError extends DomainError {
  readonly code = 'FAMILY_PAUSE_FACTS_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir os fatos do financiamento familiar.')
  }
}
