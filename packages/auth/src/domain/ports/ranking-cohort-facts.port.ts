import type {
  RankingCohortFacts,
  RankingCohortFactsRequest,
} from '@sistemazero/core/ranking-cohort-facts'

/** Observa todos os alvos; qualificação comercial da coorte pertence ao consumidor. */
export interface RankingCohortFactsRepository {
  read(request: RankingCohortFactsRequest): Promise<RankingCohortFacts>
}
