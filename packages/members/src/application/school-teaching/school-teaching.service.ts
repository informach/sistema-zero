import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  SCHOOL_MODULE_LIBRARY_SLUGS,
  SCHOOL_TEACHING_LESSONS_MAX,
  type SchoolFormationView,
  type SchoolJourneyCourseRole,
  type SchoolJourneyCourseView,
  type SchoolJourneyView,
  type SchoolLessonCardView,
  type SchoolLibraryActivityView,
  type SchoolLibraryView,
} from '@sistemazero/core/institutions'
import type { Course, Lesson, ModuleWithLessons } from '../../domain/course/course'
import { isCourseAccessible } from '../../domain/course/course'
import {
  KidsJourneyInitializingError,
  KidsJourneyUnavailableError,
} from '../../domain/kids-journey/kids-journey.errors'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { CreationSourceModeReader } from '../../domain/ports/creation-source-mode.port'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type { SchoolTeachingReader } from '../../domain/ports/school-teaching-reader.port'
import {
  familyProfileTabletLessonDrafts,
  schoolLessonTabletCompletion,
} from '../../domain/school-access/school-lesson'
import type { KidsJourneyQueryService } from '../kids-journey/kids-journey-query.service'
import type { LessonCurriculumRefsService } from '../lesson-curriculum/lesson-curriculum-refs.service'

/** As aulas publicadas do curso, em ordem (módulo e aula), como a execução da Jornada numera. */
function orderedLessons(outline: readonly ModuleWithLessons[] | undefined): Lesson[] {
  return (outline ?? []).flatMap((module) => module.lessons.filter((lesson) => lesson.isPublished))
}

function unique<T>(list: readonly T[]): T[] {
  return [...new Set(list)]
}

/** O curso da Jornada que a escola atribui: o canônico (Kids, das crianças, gravado) publicado. */
function journeyCourse(course: Course | undefined): course is Course {
  return Boolean(
    course &&
      isCourseAccessible(course.status) &&
      course.origin === 'shared_journey' &&
      course.audience === 'kids' &&
      course.learner !== 'parents' &&
      course.modality !== 'live',
  )
}

/**
 * Sistema Zero Escola, lote A3 (05/12/2026): o que quem dá aula lê do Members no app Escola. Só
 * leitura. A régua de quem pergunta é a da rota (a sessão do app Escola com vínculo de equipe, sem a
 * sessão de suporte). Nada aqui lê dado de aluno: o conteúdo é o de autoria (igual para todas as
 * escolas) e o progresso é o da PRÓPRIA conta adulta de quem pede (a Jornada do professor).
 *
 * - `journey`: os postos do currículo publicado e, no posto pedido, os cursos da trilha (2D e 3D) e a
 *   missão, com as aulas publicadas e as conclusões da conta. Os ids são os canônicos da Jornada
 *   compartilhada, os que a escola atribui.
 * - `lessons`: o cartão de até 20 aulas da Jornada (curso, tempo, BNCC, a conclusão da conta e se a
 *   aula conclui no tablet da escola, pela régua `schoolTabletCompletion` do C2).
 * - `library`: a Biblioteca Escolar publicada, com o resumo de cada atividade no ar.
 * - `formation`: as trilhas da formação (cursos específicos do Escola publicados), com as aulas e as
 *   conclusões da conta.
 */
export class SchoolTeachingService {
  constructor(
    private readonly deps: {
      curriculum: Pick<KidsJourneyQueryService, 'publishedCurriculum'>
      courses: Pick<
        CourseRepository,
        | 'findCoursesByIds'
        | 'findOutlinesByCourseIds'
        | 'listPublishedCourses'
        | 'findLessonWithContent'
      >
      content: Pick<LearningRepository, 'getStructure'>
      refs: Pick<LessonCurriculumRefsService, 'listForSchool'>
      reader: SchoolTeachingReader
      /**
       * Revisão do C3: com a fonte global das criações canônica, o perfil da família também guarda
       * os rascunhos da aula no tablet. Sem a porta, vale o modo antigo (o mais restritivo).
       */
      creationSource?: CreationSourceModeReader
    },
  ) {}

  async journey(accountId: string, level?: string): Promise<SchoolJourneyView> {
    const curriculum = await this.publishedCurriculum()
    if (!curriculum) return { stages: [], stage: null }
    const stages = curriculum.stages.map((stage) => ({ level: stage.level, title: stage.title }))
    const picked = curriculum.stages.find((stage) => stage.level === level) ?? curriculum.stages[0]
    if (!picked) return { stages, stage: null }
    const roles: [SchoolJourneyCourseRole, string][] = [
      ['base2d', picked.base2dCourseId],
      ['base3d', picked.base3dCourseId],
      ['mission', picked.missionCourseId],
    ]
    const ids = unique(roles.map(([, id]) => id))
    const [found, outlines] = await Promise.all([
      this.deps.courses.findCoursesByIds(ids),
      this.deps.courses.findOutlinesByCourseIds(ids, { publishedOnly: true }),
    ])
    const byId = new Map(found.map((course) => [course.id, course]))
    const lessonIds = ids.flatMap((id) => orderedLessons(outlines.get(id)).map((l) => l.id))
    const completions = await this.deps.reader.adultCompletions(accountId, lessonIds)
    const courses: SchoolJourneyCourseView[] = []
    for (const [role, id] of roles) {
      const course = byId.get(id)
      // Curso fora do ar (ou que não é o canônico) não aparece: a escola não conseguiria atribuir.
      if (!journeyCourse(course)) continue
      courses.push({
        role,
        courseId: course.id,
        slug: course.slug,
        title: course.title,
        lessons: orderedLessons(outlines.get(id)).map((lesson, index) => ({
          lessonId: lesson.id,
          title: lesson.title,
          number: index + 1,
          minutes: lesson.estimatedMinutes,
          completedAt: completions.get(lesson.id)?.toISOString() ?? null,
        })),
      })
    }
    return {
      stages,
      stage: {
        level: picked.level,
        title: picked.title,
        genre: picked.genre ?? null,
        goal: picked.goal ?? null,
        courses,
      },
    }
  }

  /**
   * O currículo publicado da Jornada. Revisão da A3: a política ainda sendo preparada ou não
   * publicada é "a Jornada ainda não foi publicada" (a vista vazia), não uma falha da leitura.
   */
  private async publishedCurriculum(): Promise<
    Awaited<ReturnType<KidsJourneyQueryService['publishedCurriculum']>>['curriculum']
  > {
    try {
      return (await this.deps.curriculum.publishedCurriculum()).curriculum
    } catch (error) {
      if (
        error instanceof KidsJourneyInitializingError ||
        error instanceof KidsJourneyUnavailableError
      )
        return null
      throw error
    }
  }

  async lessons(
    accountId: string,
    lessonIds: readonly string[],
  ): Promise<{ lessons: SchoolLessonCardView[] }> {
    const ids = unique(lessonIds.map((id) => id.toLowerCase())).slice(
      0,
      SCHOOL_TEACHING_LESSONS_MAX,
    )
    if (!ids.length) return { lessons: [] }
    const loaded = await Promise.all(
      ids.map((id) => this.deps.courses.findLessonWithContent(id, { includeAttachments: false })),
    )
    const found = loaded.filter(
      (lesson): lesson is NonNullable<typeof lesson> => lesson?.isPublished === true,
    )
    if (!found.length) return { lessons: [] }
    const courseIds = unique(found.map((lesson) => lesson.courseId))
    const foundIds = found.map((lesson) => lesson.id)
    const [courses, outlines, refs, completions] = await Promise.all([
      this.deps.courses.findCoursesByIds(courseIds),
      this.deps.courses.findOutlinesByCourseIds(courseIds, { publishedOnly: true }),
      this.deps.refs.listForSchool(foundIds),
      this.deps.reader.adultCompletions(accountId, foundIds),
    ])
    const byId = new Map(courses.map((course) => [course.id, course]))
    const refsOf = new Map(refs.lessons.map((item) => [item.lessonId, item.refs]))
    const familyDrafts = familyProfileTabletLessonDrafts(
      (await this.deps.creationSource?.mode()) ?? 'legacy',
    )
    const cards: SchoolLessonCardView[] = []
    for (const lesson of found) {
      const course = byId.get(lesson.courseId)
      if (!journeyCourse(course)) continue
      const position = orderedLessons(outlines.get(course.id)).findIndex((l) => l.id === lesson.id)
      if (position < 0) continue
      const stored = await this.deps.content.getStructure(lesson.id)
      cards.push({
        lessonId: lesson.id,
        courseId: course.id,
        courseSlug: course.slug,
        courseTitle: course.title,
        title: lesson.title,
        number: position + 1,
        minutes: lesson.estimatedMinutes,
        refs: (refsOf.get(lesson.id) ?? []).map((ref) => ({ code: ref.code, text: ref.text })),
        completedAt: completions.get(lesson.id)?.toISOString() ?? null,
        tabletCompletion: schoolLessonTabletCompletion(lesson, stored),
        // C3: para quem entrou no tablet com o perfil da família. Revisão do C3: os rascunhos da
        // aula abrem para ele quando a fonte global das criações é canônica.
        familyProfileTabletCompletion: schoolLessonTabletCompletion(lesson, stored, {
          lessonDrafts: familyDrafts,
        }),
      })
    }
    return { lessons: cards }
  }

  async library(): Promise<SchoolLibraryView> {
    const row = await this.deps.reader.libraryActivities(
      SCHOOL_MODULE_LIBRARY_SLUGS.biblioteca_escolar,
    )
    const activities: SchoolLibraryActivityView[] = []
    for (const item of row.activities) {
      const parsed = ActivityPublicationContentSchema.safeParse(item.content)
      // Revisão publicada fora do esquema de agora não entra no catálogo (nada é inventado).
      if (!parsed.success) continue
      const content = parsed.data
      // A escola é o uso profissional; sem versão profissional, valem todas.
      const professional = content.variants.filter((variant) => variant.audience === 'professional')
      const variants = professional.length ? professional : content.variants
      activities.push({
        activityId: item.activityId,
        revisionId: item.revisionId,
        title: item.title,
        description: content.description,
        minutes: Math.min(...variants.map((variant) => variant.estimatedMinutes)),
        devices: unique(variants.flatMap((variant) => variant.devices)),
        startingInstructions: content.startingInstructions,
        playtest: [...content.playtestProcedure],
        supports: unique(variants.flatMap((variant) => variant.supports)),
        curricularCodes: unique(content.curricularReferences.map((ref) => ref.code)),
      })
    }
    return { library: row.library, activities }
  }

  async formation(accountId: string): Promise<SchoolFormationView> {
    const published = (await this.deps.courses.listPublishedCourses('adult')).filter(
      (course) => course.origin === 'app_specific' && course.destination === 'escola',
    )
    const ids = published.map((course) => course.id)
    const outlines = await this.deps.courses.findOutlinesByCourseIds(ids, { publishedOnly: true })
    const lessonIds = ids.flatMap((id) => orderedLessons(outlines.get(id)).map((l) => l.id))
    const completions = await this.deps.reader.adultCompletions(accountId, lessonIds)
    return {
      courses: published.map((course) => ({
        courseId: course.id,
        slug: course.slug,
        title: course.title,
        subtitle: course.subtitle,
        description: course.description,
        lessons: orderedLessons(outlines.get(course.id)).map((lesson) => ({
          lessonId: lesson.id,
          title: lesson.title,
          completedAt: completions.get(lesson.id)?.toISOString() ?? null,
        })),
      })),
    }
  }
}
