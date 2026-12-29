import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CourseMilestones } from './gamification-repository.port'
import type { LearningCourseProgress } from './learning-course-progress-reader.port'
import type { LearningCourseRatingState } from './learning-course-rating-repository.port'

export interface LearningCourseState extends LearningCourseProgress {
  rating: LearningCourseRatingState
  claimedUnitIds: Set<string> | null
  milestones: CourseMilestones | null
  materialLessonIds: string[]
  showcaseLessonIds: string[]
  /** O curso tem um bloco de certificado publicado (o quadro "Neste curso você ganha"). */
  hasCertificate?: boolean
}
export interface LearningCourseStateReader {
  read(context: LearningStorageContext, courseId: string): Promise<LearningCourseState>
}
