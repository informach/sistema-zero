import type { GuardianActionAuthorization } from '../guardians/guardian-action-authorization'
import type { LearningCourseProgress } from './learning-course-progress-reader.port'

/** Current published outline/progress, not content execution or a historical certificate report. */
export interface GuardianCourseProgressReader {
  // Só o destino publicado. A abertura no Kids sempre revalida a sessão e a licença.
  gameDestination?(authorization: GuardianActionAuthorization): Promise<string | null>
  read(
    authorization: GuardianActionAuthorization,
    courseId: string,
  ): Promise<LearningCourseProgress>
}
