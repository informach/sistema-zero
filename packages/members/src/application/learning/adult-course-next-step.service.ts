import { ForbiddenError } from '@sistemazero/core/http'
import { isTeamRole } from '@sistemazero/core/identity'
import {
  COURSE_NEXT_STEPS_LIMIT,
  type CourseNextStepEntry,
  type CourseNextStepResponse,
  CourseNextStepResponseSchema,
  type CourseNextStepsResponse,
  CourseNextStepsResponseSchema,
  type MarkCourseIdeaDoneBody,
  type PutCourseNextStepBody,
} from '@sistemazero/core/learning-identity'
import { CourseNotFoundError, LessonNotFoundError } from '../../domain/course/course.errors'
import { CourseIdeaNotFoundError } from '../../domain/learning/course-next-step.errors'
import { isSavedCourseVisible } from '../../domain/learning/saved-course'
import type {
  AdultCourseNextStep,
  AdultCourseNextStepRepository,
} from '../../domain/ports/adult-course-next-step-repository.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningCourseRequest } from './learning-course-authorization'
import type { LearningOwnIdentityService } from './learning-own-identity.service'

/** A vista de sempre (sem tipo) ou, quando o pedido falou de tipo, com `kind` e `doneAt`. */
function view(row: AdultCourseNextStep, typed: boolean) {
  return {
    text: row.text,
    lessonId: row.lessonId,
    spoken: row.spoken,
    updatedAt: row.updatedAt.toISOString(),
    ...(typed ? { kind: row.kind, doneAt: row.doneAt?.toISOString() ?? null } : {}),
  }
}

/**
 * O próximo passo do adulto num curso (redesenho do Família pelo perfil Realizador, 12/12/2026):
 * "Parar e anotar onde parei" grava a frase que volta no Início e no Aprender. Mesa da família,
 * lote 4 (16/12/2026): "Leve uma ideia para casa" grava a ideia do curso (`kind: 'ideia'`), que o
 * Seu percurso lista com "Marcar como feita"; a lista da pessoa em todos os cursos é `list`.
 * Mesma identidade própria da "Minha lista" (suporte, sessão sem prova e prévia da equipe
 * recusados), só a conta adulta, sem autorização de curso: anotar não concede acesso. Curso
 * invisível à pessoa é 404 (e some da lista).
 */
export class AdultCourseNextStepService {
  constructor(
    private readonly deps: {
      own: Pick<LearningOwnIdentityService, 'resolve'>
      courses: Pick<
        CourseRepository,
        'findCourseBySlug' | 'findLesson' | 'findCoursesByIds' | 'findOutlinesByCourseIds'
      >
      steps: AdultCourseNextStepRepository
    },
  ) {}

  private async owner(request: LearningCourseRequest) {
    if (request.actor.privileged || request.actor.contentPreview)
      throw new ForbiddenError('A prévia da equipe não tem próximo passo.')
    const own = await this.deps.own.resolve(request)
    if (own.context.kind !== 'adult_account')
      throw new ForbiddenError('O próximo passo é da conta adulta.')
    if (
      own.sessionKind === 'regular' &&
      own.role &&
      isTeamRole(own.role) &&
      (request.actor.session?.app !== 'familia' ||
        request.actor.session.subjectKind !== 'adult_account')
    )
      throw new ForbiddenError('Entre com sua própria conta no Família.')
    return own
  }

  private async subject(request: LearningCourseRequest, slug: string) {
    const own = await this.owner(request)
    const course = await this.deps.courses.findCourseBySlug(slug)
    own.assertCurrent()
    if (!course || !isSavedCourseVisible(course, { kind: own.context.kind }))
      throw new CourseNotFoundError()
    return { own, course }
  }

  /** A leitura de sempre: só o `onde_parei`, na forma de antes (o Família antigo é estrito). */
  async get(request: LearningCourseRequest, slug: string): Promise<CourseNextStepResponse> {
    const { own, course } = await this.subject(request, slug)
    const row = await this.deps.steps.get(own.context, course.id)
    own.assertCurrent()
    return CourseNextStepResponseSchema.parse({ nextStep: row ? view(row, false) : null })
  }

  async put(
    request: LearningCourseRequest,
    slug: string,
    body: PutCourseNextStepBody,
  ): Promise<CourseNextStepResponse> {
    const { own, course } = await this.subject(request, slug)
    const kind = body.kind ?? 'onde_parei'
    const typed = body.kind !== undefined
    if (body.text === null) {
      await this.deps.steps.remove(own.context, course.id, kind)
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
      kind,
      courseId: course.id,
      lessonId: body.lessonId,
      text: body.text,
      spoken: body.spoken,
    })
    own.assertCurrent()
    return CourseNextStepResponseSchema.parse({ nextStep: view(row, typed) })
  }

  /** "Marcar como feita" (e desfazer) da ideia para casa do curso. Sem ideia guardada, 404. */
  async markIdeaDone(
    request: LearningCourseRequest,
    slug: string,
    body: MarkCourseIdeaDoneBody,
  ): Promise<CourseNextStepResponse> {
    const { own, course } = await this.subject(request, slug)
    const row = await this.deps.steps.setIdeaDone(own.context, course.id, body.done)
    own.assertCurrent()
    if (!row) throw new CourseIdeaNotFoundError()
    return CourseNextStepResponseSchema.parse({ nextStep: view(row, true) })
  }

  /**
   * As anotações da pessoa em todos os cursos que ela enxerga, as mais recentes primeiro: curso,
   * aula (número contado nas aulas publicadas, em ordem de módulo e aula) e texto. Aula que saiu
   * do ar fica com o id e sem número nem título.
   */
  async list(request: LearningCourseRequest): Promise<CourseNextStepsResponse> {
    const own = await this.owner(request)
    const rows = await this.deps.steps.list(own.context, COURSE_NEXT_STEPS_LIMIT)
    own.assertCurrent()
    if (rows.length === 0) return CourseNextStepsResponseSchema.parse({ nextSteps: [] })
    const courseIds = [...new Set(rows.map((row) => row.courseId))]
    const found = await this.deps.courses.findCoursesByIds(courseIds)
    own.assertCurrent()
    const visible = new Map(
      found
        .filter((course) => isSavedCourseVisible(course, { kind: own.context.kind }))
        .map((course) => [course.id, course]),
    )
    const withLesson = [
      ...new Set(
        rows.filter((row) => row.lessonId && visible.has(row.courseId)).map((r) => r.courseId),
      ),
    ]
    const outlines = withLesson.length
      ? await this.deps.courses.findOutlinesByCourseIds(withLesson, { publishedOnly: true })
      : new Map()
    own.assertCurrent()
    const lessonsById = new Map<string, { number: number; title: string }>()
    for (const modules of outlines.values()) {
      let number = 0
      for (const module of modules)
        for (const lesson of module.lessons) {
          number += 1
          lessonsById.set(lesson.id, { number, title: lesson.title })
        }
    }
    const nextSteps = rows.flatMap((row): CourseNextStepEntry[] => {
      const course = visible.get(row.courseId)
      if (!course) return []
      const lesson = row.lessonId ? lessonsById.get(row.lessonId) : undefined
      return [
        {
          kind: row.kind,
          courseId: course.id,
          courseSlug: course.slug,
          courseTitle: course.title,
          lessonId: row.lessonId,
          lessonNumber: lesson?.number ?? null,
          lessonTitle: lesson?.title ?? null,
          text: row.text,
          spoken: row.spoken,
          updatedAt: row.updatedAt.toISOString(),
          doneAt: row.kind === 'ideia' ? (row.doneAt?.toISOString() ?? null) : null,
        },
      ]
    })
    return CourseNextStepsResponseSchema.parse({ nextSteps })
  }
}
