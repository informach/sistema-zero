import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import type { CurrentCohortEvidence } from '../gamification/current-cohort'
import type {
  CurrentLeagueResult,
  CurrentLeagueState,
  CurrentMonthlyResult,
  CurrentRankingAges,
} from '../gamification/current-ranking'
import type { LeagueTier } from '../gamification/league'
import type { GamificationCohortRepository } from './gamification-cohort.port'
export interface CurrentRankingStore extends GamificationCohortRepository {
  monthly(
    evidence: CurrentCohortEvidence,
    ages: CurrentRankingAges,
    input: {
      monthKey: string
      limit: number
      targetUserId?: string
      after?: { xp: number; userId: string }
    },
  ): Promise<CurrentMonthlyResult>
  league(
    evidence: CurrentCohortEvidence,
    ages: CurrentRankingAges,
    historicalBand?: AgeBand | null,
  ): Promise<CurrentLeagueResult>
  ownLeagueState(
    viewer: CurrentLearningActorContext,
    weekKey: string,
  ): Promise<CurrentLeagueState | null>
  enroll(
    evidence: CurrentCohortEvidence,
    ages: CurrentRankingAges,
    tier: LeagueTier,
  ): Promise<CurrentLeagueState>
}
