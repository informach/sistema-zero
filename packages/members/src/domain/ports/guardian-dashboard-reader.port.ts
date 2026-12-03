import type { LearningTopicSummary } from '@sistemazero/core/learning'
import type { ChildSkillsView } from '@sistemazero/core/skills'
import type { GuardianActionAuthorization } from '../guardians/guardian-action-authorization'
import type { GamificationProfileRecord } from './gamification-repository.port'
import type { KidsJourneyProfileState } from './kids-journey-repository.port'

/** Snapshot facts, not a financial/access decision or a child execution context. */
export interface GuardianDashboardFacts {
  profileId: string
  journey: KidsJourneyProfileState
  /** Missing aggregate stays absent; it is never replaced by a fabricated zero-XP record. */
  gamification: GamificationProfileRecord | null
  badgesCount: number
  coursesInProgress: number
  coursesCompleted: number
  submissionsCount: number
  learningTopics: LearningTopicSummary[]
  skills: ChildSkillsView
  limits: { skills: boolean; topics: boolean }
  week: {
    xpEarned: number
    lessonsCompleted: number
    quizzesPassed: number
    badgesUnlocked: number
    submissionsSubmitted: number
  }
}
export interface GuardianDashboardReader {
  read(authorization: GuardianActionAuthorization): Promise<GuardianDashboardFacts>
}
