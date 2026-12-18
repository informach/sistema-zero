import { DomainError } from '@sistemazero/core/errors'

/**
 * A estratégia e a meta só mudam com a prova aberta (o "mostrar o processo" muda também depois de
 * entregar). Ou a atividade não é uma prova.
 */
export class ActivityAssessmentPlanClosedError extends DomainError {
  readonly code = 'ACTIVITY_ASSESSMENT_PLAN_CLOSED'
  constructor(message = 'A prova já foi entregue: o plano não muda mais.') {
    super(message)
  }
}
