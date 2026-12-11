import { DomainError } from '@sistemazero/core/errors'

/** Código legado preservado; exige responsabilidade nominal para esta finalidade. → 403 */
export class LearnerRemovalPrincipalRequiredError extends DomainError {
  readonly code = 'LEARNER_REMOVAL_PRINCIPAL_REQUIRED'
  constructor() {
    super('Confirme sua responsabilidade por este perfil na sua própria conta para continuar.')
  }
}
/** Já há exclusão em andamento, o prazo de desistir passou ou a operação não confere. → 409 */
export class LearnerRemovalConflictError extends DomainError {
  readonly code = 'LEARNER_REMOVAL_CONFLICT'
  constructor(message = 'A exclusão deste perfil mudou. Abra a página de novo.') {
    super(message)
  }
}
/** A criança tem vínculo ativo com uma escola: a escola encerra antes. → 409 */
export class LearnerRemovalSchoolLinkedError extends DomainError {
  readonly code = 'LEARNER_REMOVAL_SCHOOL_LINKED'
  constructor() {
    super(
      'A criança está ligada a uma escola pelo Sistema Zero. Peça à escola para encerrar o vínculo antes de excluir o perfil.',
    )
  }
}
/** O propósito não pôde ser lido dentro da janela. → 503 (o par tenta de novo) */
export class LearnerRemovalPurposeUnavailableError extends DomainError {
  readonly code = 'LEARNER_REMOVAL_PURPOSE_UNAVAILABLE'
  constructor() {
    super('O propósito da exclusão não pôde ser lido agora.')
  }
}
