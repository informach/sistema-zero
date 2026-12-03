import { DomainError } from '@sistemazero/core/errors'

export class AdultRemovalPurposeUnavailableError extends DomainError {
  readonly code = 'ADULT_REMOVAL_PURPOSE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o propósito de remoção adulta. Tente novamente.')
  }
}
