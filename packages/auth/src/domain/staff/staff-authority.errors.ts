import { DomainError } from '@sistemazero/core/errors'

export class StaffAuthorityUnavailableError extends DomainError {
  readonly code = 'STAFF_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a autorização da equipe agora. Tente novamente.')
  }
}
