import { DomainError } from '@sistemazero/core/errors'

export class PensaExecutionUnavailableError extends DomainError {
  readonly code = 'PENSA_EXECUTION_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir este projeto agora.')
  }
}
export class PensaExecutionConflictError extends DomainError {
  readonly code = 'PENSA_EXECUTION_CONFLICT'
  constructor() {
    super('O projeto ou a referência mudou. Atualize antes de continuar.')
  }
}
