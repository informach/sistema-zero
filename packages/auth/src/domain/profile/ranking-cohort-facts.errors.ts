import { DomainError } from '@sistemazero/core/errors'

export class RankingCohortFactsUnavailableError extends DomainError {
  readonly code = 'RANKING_COHORT_FACTS_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir os fatos atuais da seleção de sujeitos.')
  }
}
