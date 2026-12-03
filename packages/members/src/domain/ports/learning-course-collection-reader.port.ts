import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CourseMilestones } from './gamification-repository.port'
import type { LearningCourseProgress } from './learning-course-progress-reader.port'

/** Fatos qualificados da coleção inteira no mesmo snapshot, sem autorização por UUID isolado. */
export interface LearningCourseCollectionReader {
  read(
    context: LearningStorageContext,
    courseIds: readonly string[],
  ): Promise<{
    courses: ReadonlyMap<string, LearningCourseProgress>
    milestones: ReadonlyMap<string, CourseMilestones>
  }>
}
