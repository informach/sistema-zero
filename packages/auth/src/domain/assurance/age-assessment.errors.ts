import { DomainError } from '@sistemazero/core/errors'

export class AgeAssessmentSubjectNotFoundError extends DomainError {
  readonly code = 'AGE_ASSESSMENT_SUBJECT_NOT_FOUND'
  constructor() {
    super('A pessoa não foi encontrada ou não está disponível para avaliação.')
  }
}

export class AgeAssessmentConflictError extends DomainError {
  readonly code = 'AGE_ASSESSMENT_CONFLICT'
  constructor() {
    super('A avaliação, o cadastro ou o pedido mudou. Atualize antes de continuar.')
  }
}
export class AgeAssessmentUnavailableError extends DomainError {
  readonly code = 'AGE_ASSESSMENT_UNAVAILABLE'
  constructor() {
    super('Não foi possível confirmar a avaliação agora. Tente novamente.')
  }
}
