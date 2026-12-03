import type { GuardianActionAuthorization } from '../guardians/guardian-action-authorization'
import type { LearningCourseProgress } from './learning-course-progress-reader.port'

/** Current published outline/progress, not content execution or a historical certificate report. */
export interface GuardianCourseProgressReader {
  read(
    authorization: GuardianActionAuthorization,
    courseId: string,
  ): Promise<LearningCourseProgress>
}
