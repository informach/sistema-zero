import { DomainError } from '@sistemazero/core/errors'
export class TeamOperationAuthorityUnavailableError extends DomainError {
  readonly code = 'TEAM_OPERATION_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a equipe atual. Tente novamente.')
  }
}
