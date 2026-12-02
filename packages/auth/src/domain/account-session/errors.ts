import { DomainError } from '@sistemazero/core/errors'
export class OwnRegularSessionUnavailableError extends DomainError {
  readonly code = 'OWN_REGULAR_SESSION_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a sessão atual. Tente novamente.')
  }
}

export class OwnParentSessionUnavailableError extends DomainError {
  readonly code = 'OWN_PARENT_SESSION_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a sessão dos responsáveis. Tente novamente.')
  }
}
