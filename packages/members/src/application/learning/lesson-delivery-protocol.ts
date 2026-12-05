import type { Course } from '../../domain/course/course'
import type { CheckAccessService } from '../access/check-access.service'

/** O protocolo de cópia precisa do curso autorizado; não exige nem constrói uma matrícula. */
export interface LessonDeliveryCourseAccess {
  requireById(
    accountOrigin: string | null,
    courseId: string,
    privileged: boolean,
    learnerId: string | undefined,
    scope: Parameters<CheckAccessService['requireById']>[4],
    session?: Parameters<CheckAccessService['requireById']>[5],
  ): Promise<{ course: Course }>
}
