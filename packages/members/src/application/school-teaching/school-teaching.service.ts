import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import { AgeBandSchema, nextAgeBand } from '@sistemazero/core/age-bands'
import { findBnccSkill } from '@sistemazero/core/bncc'
import {
  SCHOOL_MODULE_LIBRARY_SLUGS,
  SCHOOL_TEACHING_LESSONS_MAX,
  type SchoolBandTrackItemView,
  type SchoolBandTracksView,
  type SchoolBandTrackView,
  type SchoolFormationView,
  type SchoolLessonCardView,
  type SchoolLibraryActivityView,
  type SchoolLibraryView,
} from '@sistemazero/core/institutions'
import type { SocioemotionalSkill } from '@sistemazero/core/socioemotional'
import type {
  LearnerTrackReader,
  OpenableTrackItem,
  PublishedBandTrack,
} from '../../domain/band-tracks/band-tracks'
import type { Course, Lesson, ModuleWithLessons } from '../../domain/course/course'
import { isCourseAccessible } from '../../domain/course/course'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { CreationSourceModeReader } from '../../domain/ports/creation-source-mode.port'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type { SchoolTeachingReader } from '../../domain/ports/school-teaching-reader.port'
import {
  familyProfileTabletLessonDrafts,
  schoolLessonTabletCompletion,
} from '../../domain/school-access/school-lesson'
import { ValidationError } from '../../domain/shared/errors'
import type { BandAuthoringService } from '../band-authoring/band-authoring.service'
import type { LessonCurriculumRefsService } from '../lesson-curriculum/lesson-curriculum-refs.service'

/** As aulas publicadas do curso, em ordem (módulo e aula), como a execução da Jornada numera. */
function orderedLessons(outline: readonly ModuleWithLessons[] | undefined): Lesson[] {
  return (outline ?? []).flatMap((module) => module.lessons.filter((lesson) => lesson.isPublished))
}

function unique<T>(list: readonly T[]): T[] {
  return [...new Set(list)]
}

/** As marcações do curso de uma aula: a BNCC do curso (com o texto oficial) e as competências. */
export interface LessonCourseMarks {
  refs: { code: string; text: string }[]
  socioSkills: SocioemotionalSkill[]
}

/** O canônico das crianças (Kids, das crianças, gravado), o que a escola atribui. */
function canonicalKidsCourse(course: Course): boolean {
  return (
    course.origin === 'shared_journey' &&
    course.audience === 'kids' &&
    course.learner !== 'parents' &&
    course.modality !== 'live'
  )
}

/** O curso que a escola atribui: o canônico (Kids, das crianças, gravado) publicado. */
function journeyCourse(course: Course | undefined): course is Course {
  return Boolean(course && isCourseAccessible(course.status) && canonicalKidsCourse(course))
}

/** O curso abre no app Escola: o das trilhas (o canônico das crianças) ou o da formação. */
function opensInSchool(course: Course | undefined): course is Course {
  return Boolean(
    course &&
      isCourseAccessible(course.status) &&
      (canonicalKidsCourse(course) ||
        (course.origin === 'app_specific' && course.destination === 'escola')),
  )
}

/**
 * Sistema Zero Escola, lote A3 (05/12/2026): o que quem dá aula lê do Members no app Escola. Só
 * leitura. A régua de quem pergunta é a da rota (a sessão do app Escola com vínculo de equipe, sem a
 * sessão de suporte). Nada aqui lê dado de aluno: o conteúdo é o de autoria (igual para todas as
 * escolas) e o progresso é o da PRÓPRIA conta adulta de quem pede (a Jornada do professor).
 *
 * - `bandTracks` (trilhas por faixa, U3): as trilhas publicadas de uma faixa, com as aulas de cada
 *   curso (as que a escola atribui), as marcações (BNCC e competências), os desafios da faixa à
 *   frente, o guia da faixa e as conclusões da conta.
 * - `lessons`: o cartão de até 20 aulas da Jornada (curso, tempo, BNCC, a conclusão da conta e se a
 *   aula conclui no tablet da escola, pela régua `schoolTabletCompletion` do C2).
 * - `library`: a Biblioteca Escolar publicada, com o resumo de cada atividade no ar.
 * - `formation`: as trilhas da formação (cursos específicos do Escola publicados), com as aulas e as
 *   conclusões da conta.
 */
export class SchoolTeachingService {
  constructor(
    private readonly deps: {
      /** Trilhas por faixa (U3): as trilhas publicadas do Kids e as seguintes de cada uma. */
      tracks: Pick<LearnerTrackReader, 'published' | 'byIds'>
      /** As faixas (o guia de cada uma) e as áreas, como a autoria editou. */
      bands: Pick<BandAuthoringService, 'bands' | 'areas'>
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

  /**
   * Trilhas por faixa (U3, prancha Esc-Trilhas): as trilhas publicadas do Kids na faixa pedida (a
   * Realizador não é faixa de turma). Só entra o curso que a escola atribui (o canônico das
   * crianças, publicado) e a atividade no ar; a trilha sem item não aparece. Os desafios são os
   * itens marcados como desafio nas trilhas seguintes, da faixa à frente (a regra do Kids).
   */
  async bandTracks(accountId: string, rawBand: string | undefined): Promise<SchoolBandTracksView> {
    const parsed = AgeBandSchema.safeParse(rawBand)
    if (!parsed.success || parsed.data === 'realizador')
      throw new ValidationError('Escolha a faixa de uma turma.')
    const band = parsed.data
    const [published, settings, areas, library] = await Promise.all([
      this.deps.tracks.published('kids'),
      this.deps.bands.bands(),
      this.deps.bands.areas(),
      this.deps.reader.libraryActivities(SCHOOL_MODULE_LIBRARY_SLUGS.biblioteca_escolar),
    ])
    const own = published.filter((track) => track.ageBand === band)
    const ahead = nextAgeBand(band)
    const nextIds = unique(own.flatMap((track) => (track.nextTrackId ? [track.nextTrackId] : [])))
    const following =
      ahead && nextIds.length
        ? (await this.deps.tracks.byIds(nextIds, 'kids')).filter((t) => t.ageBand === ahead)
        : []
    const guideId = settings.find((item) => item.band === band)?.guideCourseId ?? null
    const courseIds = unique([
      ...[...own, ...following].flatMap((track) =>
        track.items.filter((item) => item.kind === 'course').map((item) => item.id),
      ),
      ...(guideId ? [guideId] : []),
    ])
    const [found, outlines, marks] = await Promise.all([
      this.deps.courses.findCoursesByIds(courseIds),
      this.deps.courses.findOutlinesByCourseIds(courseIds, { publishedOnly: true }),
      this.deps.reader.courseMarks(courseIds),
    ])
    const byId = new Map(found.map((course) => [course.id, course]))
    const assignable = courseIds.filter((id) => journeyCourse(byId.get(id)))
    const lessonIds = assignable.flatMap((id) => orderedLessons(outlines.get(id)).map((l) => l.id))
    const [completions, lessonRefs] = await Promise.all([
      this.deps.reader.adultCompletions(accountId, lessonIds),
      this.deps.refs.listForSchool(lessonIds),
    ])
    const refsOf = new Map(
      lessonRefs.lessons.map((item) => [item.lessonId, item.refs.map((ref) => ref.code)]),
    )
    const schoolActivities = new Set(library.activities.map((activity) => activity.activityId))
    const itemView = (item: OpenableTrackItem): SchoolBandTrackItemView | null => {
      if (item.kind === 'activity')
        return {
          kind: 'activity',
          id: item.id,
          slug: null,
          title: item.title,
          subtitle: item.subtitle,
          description: null,
          lessons: null,
          schoolLibrary: schoolActivities.has(item.id),
          done: false,
          bnccCodes: [],
          socioSkills: [],
        }
      const course = byId.get(item.id)
      if (!journeyCourse(course)) return null
      const lessons = orderedLessons(outlines.get(course.id)).map((lesson, index) => ({
        lessonId: lesson.id,
        title: lesson.title,
        number: index + 1,
        minutes: lesson.estimatedMinutes,
        completedAt: completions.get(lesson.id)?.toISOString() ?? null,
      }))
      if (!lessons.length) return null
      const mark = marks.get(course.id)
      return {
        kind: 'course',
        id: course.id,
        slug: course.slug,
        title: course.title,
        subtitle: course.subtitle,
        description: course.description || null,
        lessons,
        schoolLibrary: false,
        done: lessons.every((lesson) => lesson.completedAt !== null),
        bnccCodes: unique([
          ...(mark?.bnccCodes ?? []),
          ...lessons.flatMap((lesson) => refsOf.get(lesson.lessonId) ?? []),
        ]),
        socioSkills: mark?.socioSkills ?? [],
      }
    }
    const trackView = (track: PublishedBandTrack): SchoolBandTrackView => ({
      id: track.id,
      name: track.name,
      objective: track.objective,
      areaSlug: track.areaSlug,
      goals: [...track.goals],
      items: track.items.flatMap((item) => {
        const view = itemView(item)
        return view ? [view] : []
      }),
    })
    const tracks = own.map(trackView).filter((track) => track.items.length > 0)
    const challengeItems = following.flatMap((track) =>
      track.items.flatMap((item) => {
        const view = item.challenge ? itemView(item) : null
        return view ? [{ ...view, trackId: track.id, trackName: track.name }] : []
      }),
    )
    const guide = guideId ? byId.get(guideId) : undefined
    const used = new Set(tracks.map((track) => track.areaSlug))
    return {
      band,
      areas: areas
        .filter((area) => !area.archived && used.has(area.slug))
        .map((area) => ({ slug: area.slug, name: area.name })),
      tracks,
      challenges: ahead && challengeItems.length ? { band: ahead, items: challengeItems } : null,
      // O guia só entra se abrir no Escola (o curso das trilhas ou um curso da formação).
      guide: opensInSchool(guide) ? { slug: guide.slug, title: guide.title } : null,
    }
  }

  /**
   * Trilhas por faixa (U3, prancha Esc-Relatorio): as marcações do curso de cada aula pedida (a BNCC
   * do curso, com o texto do catálogo oficial, e as competências socioemocionais), para o relatório
   * da escola somar às referências da própria aula.
   */
  async lessonCourseMarks(
    lessonIds: readonly string[],
  ): Promise<
    Map<string, { refs: { code: string; text: string }[]; socioSkills: SocioemotionalSkill[] }>
  > {
    const courseOf = await this.deps.reader.lessonCourses(lessonIds)
    const marks = await this.deps.reader.courseMarks(unique([...courseOf.values()]))
    const out = new Map<
      string,
      { refs: { code: string; text: string }[]; socioSkills: SocioemotionalSkill[] }
    >()
    for (const [lessonId, courseId] of courseOf) {
      const mark = marks.get(courseId)
      if (!mark) continue
      out.set(lessonId, {
        refs: mark.bnccCodes.map((code) => ({ code, text: findBnccSkill(code)?.text ?? '' })),
        socioSkills: mark.socioSkills,
      })
    }
    return out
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
