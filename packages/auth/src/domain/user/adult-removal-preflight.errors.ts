import { DomainError } from '@sistemazero/core/errors'

export class AdultRemovalPreflightUnavailableError extends DomainError {
  readonly code = 'ADULT_REMOVAL_PREFLIGHT_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o inventário de remoção agora. Tente novamente.')
  }
}
