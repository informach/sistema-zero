import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { Course, ModuleWithLessons } from '../course/course'

/** Current published catalogue only. Historical course IDs remain untouched in stored facts. */
export interface LearningCourseProgress {
  course: Course
  modules: ModuleWithLessons[]
  completedLessonIds: string[]
  totalLessons: number
  completedLessons: number
  lastCompletedAt: Date | null
  lastAccess: { lessonId: string; at: Date } | null
}

export interface LearningCourseProgressReader {
  /** Private learner execution state, not parental/staff reporting or a content license. */
  read(context: LearningStorageContext, courseId: string): Promise<LearningCourseProgress>
}
