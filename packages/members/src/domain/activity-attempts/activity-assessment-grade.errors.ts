import { DomainError } from '@sistemazero/core/errors'

/** A tentativa ou o passo não são desta criança (ou não existem mais): o mesmo 404 da guarda. */
export class ActivityAssessmentGradeNotFoundError extends DomainError {
  readonly code = 'ACTIVITY_ASSESSMENT_GRADE_NOT_FOUND'
  constructor() {
    super('Não encontramos esta resposta da prova.')
  }
}

/**
 * A resposta não recebe nota: a prova ainda não foi encerrada, não é uma avaliação, o passo não é
 * o item c explicado da 2ª fase da OBMEP ou ficou em branco.
 */
export class ActivityAssessmentGradeNotGradableError extends DomainError {
  readonly code = 'ACTIVITY_ASSESSMENT_GRADE_NOT_GRADABLE'
  constructor(message = 'Esta resposta não recebe nota.') {
    super(message)
  }
}
