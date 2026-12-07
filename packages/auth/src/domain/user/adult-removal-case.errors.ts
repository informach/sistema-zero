import { DomainError } from '@sistemazero/core/errors'

export class AdultRemovalCaseConflictError extends DomainError {
  readonly code = 'ADULT_REMOVAL_CASE_CONFLICT'
  constructor() {
    super('O caso ou o escopo mudou. Atualize a análise antes de continuar.')
  }
}
export class AdultRemovalCaseUnavailableError extends DomainError {
  readonly code = 'ADULT_REMOVAL_CASE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o caso de remoção agora. Tente novamente.')
  }
}
export class AdultRemovalCaseNotFoundError extends DomainError {
  readonly code = 'ADULT_REMOVAL_CASE_NOT_FOUND'
  constructor() {
    super('Caso de remoção não encontrado.')
  }
}
export class AdultRemovalCaseReviewRequiredError extends DomainError {
  readonly code = 'ADULT_REMOVAL_CASE_REVIEW_REQUIRED'
  constructor() {
    super('A remoção anterior precisa de revisão antes de preparar outro protocolo.')
  }
}
/**
 * A execução da remoção V2 está desligada (`ADULT_REMOVAL_V2_ENABLED`): confirmar bloquearia a conta
 * na hora e deixaria a operação parada sem quem a execute. Nada é gravado.
 */
export class AdultRemovalPausedError extends DomainError {
  readonly code = 'ADULT_REMOVAL_PAUSED'
  constructor() {
    super(
      'A remoção de contas está desligada neste ambiente. Nada foi bloqueado; confirme quando ela for ligada.',
    )
  }
}
