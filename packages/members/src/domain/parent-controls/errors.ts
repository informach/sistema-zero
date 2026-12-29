import { DomainError } from '@sistemazero/core/errors'

export class ParentAuthorityUnavailableError extends DomainError {
  readonly code = 'PARENT_AUTHORITY_UNAVAILABLE'
  constructor(cause?: unknown) {
    super('Não foi possível conferir a autorização do responsável. Tente novamente.')
    this.cause = cause
  }
}
