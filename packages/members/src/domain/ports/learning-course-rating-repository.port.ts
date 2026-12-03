import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CourseRating } from '../rating/course-rating'
import type { CourseRatingUpsert } from './course-rating-repository.port'

export interface LearningCourseRatingState {
  rating: CourseRating | null
  /** Uma candidata V1 por UUID não é uma opinião atribuída a este sujeito. */
  legacy: 'absent' | 'requires_classification'
  classificationReasons: ('legacy_rating_unclassified' | 'reward_namespace_conflict')[]
}

export interface LearningCourseRatingRepository {
  find(context: LearningStorageContext, courseId: string): Promise<LearningCourseRatingState>
  upsert(
    context: LearningStorageContext,
    courseId: string,
    fields: CourseRatingUpsert,
  ): Promise<CourseRating>
}
