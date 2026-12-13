import { ForbiddenError } from '@sistemazero/core/http'
import { isTeamRole } from '@sistemazero/core/identity'
import {
  type CourseNextStepResponse,
  CourseNextStepResponseSchema,
  type PutCourseNextStepBody,
} from '@sistemazero/core/learning-identity'
import { CourseNotFoundError, LessonNotFoundError } from '../../domain/course/course.errors'
import { isSavedCourseVisible } from '../../domain/learning/saved-course'
import type { AdultCourseNextStepRepository } from '../../domain/ports/adult-course-next-step-repository.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningCourseRequest } from './learning-course-authorization'
import type { LearningOwnIdentityService } from './learning-own-identity.service'

/**
 * O próximo passo do adulto num curso (redesenho do Família pelo perfil Realizador, 12/12/2026):
 * "Parar e anotar onde parei" e "Leve uma ideia para casa" gravam uma frase que volta no Início e
 * no Aprender. Mesma identidade própria da "Minha lista" (suporte, sessão sem prova e prévia da
 * equipe recusados), só a conta adulta, sem autorização de curso: anotar não concede acesso.
 * Curso invisível à pessoa é 404.
 */
export class AdultCourseNextStepService {
  constructor(
    private readonly deps: {
      own: Pick<LearningOwnIdentityService, 'resolve'>
      courses: Pick<CourseRepository, 'findCourseBySlug' | 'findLesson'>
      steps: AdultCourseNextStepRepository
    },
  ) {}

  private async subject(request: LearningCourseRequest, slug: string) {
    if (request.actor.privileged)
      throw new ForbiddenError('A prévia da equipe não tem próximo passo.')
    const own = await this.deps.own.resolve(request)
    if (own.context.kind !== 'adult_account')
      throw new ForbiddenError('O próximo passo é da conta adulta.')
    if (own.sessionKind === 'regular' && own.role && isTeamRole(own.role))
      throw new ForbiddenError('Atualize sua sessão para abrir a prévia da equipe.')
    const course = await this.deps.courses.findCourseBySlug(slug)
    own.assertCurrent()
    if (!course || !isSavedCourseVisible(course, { kind: own.context.kind }))
      throw new CourseNotFoundError()
    return { own, course }
  }

  async get(request: LearningCourseRequest, slug: string): Promise<CourseNextStepResponse> {
    const { own, course } = await this.subject(request, slug)
    const row = await this.deps.steps.get(own.context, course.id)
    own.assertCurrent()
    return CourseNextStepResponseSchema.parse({
      nextStep: row
        ? {
            text: row.text,
            lessonId: row.lessonId,
            spoken: row.spoken,
            updatedAt: row.updatedAt.toISOString(),
          }
        : null,
    })
  }

  async put(
    request: LearningCourseRequest,
    slug: string,
    body: PutCourseNextStepBody,
  ): Promise<CourseNextStepResponse> {
    const { own, course } = await this.subject(request, slug)
    if (body.text === null) {
      await this.deps.steps.remove(own.context, course.id)
      own.assertCurrent()
      return CourseNextStepResponseSchema.parse({ nextStep: null })
    }
    if (body.lessonId !== null) {
      const lesson = await this.deps.courses.findLesson(body.lessonId)
      own.assertCurrent()
      if (!lesson || lesson.courseId !== course.id || !lesson.isPublished)
        throw new LessonNotFoundError()
    }
    const row = await this.deps.steps.put(own.context, {
      courseId: course.id,
      lessonId: body.lessonId,
      text: body.text,
      spoken: body.spoken,
    })
    own.assertCurrent()
    return CourseNextStepResponseSchema.parse({
      nextStep: {
        text: row.text,
        lessonId: row.lessonId,
        spoken: row.spoken,
        updatedAt: row.updatedAt.toISOString(),
      },
    })
  }
}
