import type { LearningTopicSummary } from '@sistemazero/core/learning'
import type { ChildSkillsView } from '@sistemazero/core/skills'
import type { GuardianActionAuthorization } from '../guardians/guardian-action-authorization'
import type { GamificationProfileRecord } from './gamification-repository.port'

/** Snapshot facts, not a financial/access decision or a child execution context. */
export interface GuardianDashboardFacts {
  profileId: string
  /** Missing aggregate stays absent; it is never replaced by a fabricated zero-XP record. */
  gamification: GamificationProfileRecord | null
  badgesCount: number
  coursesInProgress: number
  coursesCompleted: number
  /** Mesa da família: os cursos começados e não concluídos, os mais recentes primeiro (até 20). */
  courses?: GuardianDashboardCourse[]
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
export interface GuardianDashboardCourse {
  courseId: string
  title: string
  currentLesson: number
  totalLessons: number
  completedLessons: number
}
export interface GuardianDashboardReader {
  read(authorization: GuardianActionAuthorization): Promise<GuardianDashboardFacts>
}
