import type { FamilyPauseReturnRequest } from '@sistemazero/core/family-commerce/pause-return'
import { DomainError } from '../shared/errors'

export interface FamilyPauseReturnEvidence {
  readonly hasFundedBase: boolean
  assertCurrent(): void
}
export interface FamilyPauseReturnSource {
  read(input: FamilyPauseReturnRequest): Promise<FamilyPauseReturnEvidence>
}
export class FamilyPauseReturnUnavailableError extends DomainError {
  readonly code = 'FAMILY_PAUSE_RETURN_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o retorno da família.')
  }
}
