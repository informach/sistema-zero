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
/** O propósito de remover o login não substitui a confirmação própria de apagar o histórico. */
export class AdultRemovalOwnProfilePendingError extends DomainError {
  readonly code = 'ADULT_REMOVAL_OWN_PROFILE_PENDING'
  constructor() {
    super(
      'Esta conta é titular de um perfil de aprendizagem. O titular precisa concluir a exclusão desse perfil, com o prazo de sete dias para desistir, antes de remover o login. A conta continua disponível para acompanhar ou cancelar o pedido.',
    )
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
/**
 * O adulto é o único responsável ativo de alguma criança: removê-lo deixaria a criança sem ninguém
 * e sem poder estudar. Antes, a família exclui a criança (exclusão da criança) ou convida outro
 * responsável. Nada é gravado.
 */
export class AdultRemovalSoleGuardianError extends DomainError {
  readonly code = 'ADULT_REMOVAL_SOLE_GUARDIAN'
  constructor(readonly childCount: number) {
    super(
      `Esta conta é a única responsável por ${childCount === 1 ? 'uma criança' : `${childCount} crianças`}. Antes de remover, exclua a criança pela exclusão da criança ou convide outro responsável.`,
    )
  }
}
