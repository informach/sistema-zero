import type {
  RankingCohortFacts,
  RankingCohortFactsRequest,
} from '@sistemazero/core/ranking-cohort-facts'
import type { CurrentCohortWindow } from '../gamification/current-cohort'

export interface RankingCohortFactsAuthority {
  read(request: RankingCohortFactsRequest, window: CurrentCohortWindow): Promise<RankingCohortFacts>
}
