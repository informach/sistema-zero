import { ForbiddenError } from '@sistemazero/core/http'
import { isTeamRole } from '@sistemazero/core/identity'
import {
  SAVED_COURSES_LIMIT,
  type SaveCourseResponse,
  SaveCourseResponseSchema,
  type SavedCoursesResponse,
  SavedCoursesResponseSchema,
  type UnsaveCourseResponse,
  UnsaveCourseResponseSchema,
} from '@sistemazero/core/learning-identity'
import { CourseNotFoundError } from '../../domain/course/course.errors'
import {
  isSavedCourseVisible,
  SAVED_COURSES_SCAN_LIMIT,
  type SavedCourseViewer,
} from '../../domain/learning/saved-course'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningSavedCourseRepository } from '../../domain/ports/learning-saved-course-repository.port'
import type { LearningCourseRequest } from './learning-course-authorization'
import type { LearningOwnIdentityService } from './learning-own-identity.service'

/**
 * "Minha lista" (proposta Família 1.8): o sujeito de estudo guarda cursos que enxerga. Usa a
 * identidade própria da classificação nativa (suporte, sessão sem prova e prévia da equipe são
 * recusados do mesmo jeito), mas NÃO a autorização do curso: guardar não exige, não concede e não
 * simula matrícula, e nunca toca progresso. Curso invisível ao sujeito é 404 ao guardar/tirar e
 * some da leitura (a linha fica).
 */
export class LearnerSavedCoursesService {
  constructor(
    private readonly deps: {
      own: Pick<LearningOwnIdentityService, 'resolve'>
      courses: Pick<CourseRepository, 'findCourseBySlug' | 'findCoursesByIds'>
      saved: LearningSavedCourseRepository
    },
  ) {}

  private async subject(request: LearningCourseRequest) {
    if (request.actor.privileged || request.actor.contentPreview)
      throw new ForbiddenError('A prévia da equipe não tem lista de aluno.')
    const own = await this.deps.own.resolve(request)
    if (
      own.context.kind === 'adult_account' &&
      own.sessionKind === 'regular' &&
      own.role &&
      isTeamRole(own.role) &&
      (request.actor.session?.app !== 'familia' ||
        request.actor.session.subjectKind !== 'adult_account')
    )
      throw new ForbiddenError('Entre com sua própria conta no Família.')
    const viewer: SavedCourseViewer = { kind: own.context.kind }
    return { own, viewer }
  }

  private async visibleCourse(slug: string, viewer: SavedCourseViewer) {
    const course = await this.deps.courses.findCourseBySlug(slug)
    if (!course || !isSavedCourseVisible(course, viewer)) throw new CourseNotFoundError()
    return course
  }

  async list(request: LearningCourseRequest): Promise<SavedCoursesResponse> {
    const { own, viewer } = await this.subject(request),
      rows = await this.deps.saved.list(own.context, SAVED_COURSES_SCAN_LIMIT)
    own.assertCurrent()
    const found = rows.length
        ? await this.deps.courses.findCoursesByIds([...new Set(rows.map((row) => row.courseId))])
        : [],
      byId = new Map(found.map((course) => [course.id, course]))
    own.assertCurrent()
    const courses = rows
      .flatMap((row) => {
        const course = byId.get(row.courseId)
        return course && isSavedCourseVisible(course, viewer)
          ? [{ courseId: course.id, courseSlug: course.slug, savedAt: row.savedAt.toISOString() }]
          : []
      })
      .slice(0, SAVED_COURSES_LIMIT)
    return SavedCoursesResponseSchema.parse({ courses })
  }

  async save(request: LearningCourseRequest, slug: string): Promise<SaveCourseResponse> {
    const { own, viewer } = await this.subject(request),
      course = await this.visibleCourse(slug, viewer)
    own.assertCurrent()
    const row = await this.deps.saved.save(own.context, course.id)
    own.assertCurrent()
    return SaveCourseResponseSchema.parse({ saved: true, savedAt: row.savedAt.toISOString() })
  }

  async remove(request: LearningCourseRequest, slug: string): Promise<UnsaveCourseResponse> {
    const { own, viewer } = await this.subject(request),
      course = await this.visibleCourse(slug, viewer)
    own.assertCurrent()
    await this.deps.saved.remove(own.context, course.id)
    own.assertCurrent()
    return UnsaveCourseResponseSchema.parse({ saved: false })
  }
}
