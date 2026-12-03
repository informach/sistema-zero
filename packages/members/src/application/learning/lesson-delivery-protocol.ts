import type { Course } from '../../domain/course/course'
import type { CheckAccessService } from '../access/check-access.service'

/** O protocolo de cópia precisa do curso autorizado; não exige nem constrói uma matrícula. */
export interface LessonDeliveryCourseAccess {
  requireById(...args: Parameters<CheckAccessService['requireById']>): Promise<{ course: Course }>
}
