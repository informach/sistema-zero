import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackItemView, LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { PublishedCourseMetadata } from '@sistemazero/core/course/published-catalog'
import type { SavedCourseView } from '@sistemazero/core/learning-identity'
import { isCourseDone } from '@/lib/course-levels'
import type { CatalogCourseView, CourseProgress, MyCourseView } from '@/lib/types'

/**
 * As prateleiras do Aprender (proposta Família 1.8, 04/12/2026), puras: quem decide acesso,
 * progresso e o que está salvo é o servidor (Members); aqui só se escolhe o que vai em cada uma.
 */
export type LearnCourse = Omit<CatalogCourseView, 'salesPageUrl'> & {
  /** A coleção própria preservada não fornece os dados comerciais da vitrine. */
  salesPageUrl?: CatalogCourseView['salesPageUrl']
  progress: CourseProgress | null
  /** Última aula efetivamente acessada, vinda de Meus cursos; o catálogo não inventa início. */
  continueLessonId?: string | null
  /**
   * Curso para pais (catálogo Kids, `learner: parents`): fica fora das trilhas 2D/3D e ganha a
   * prateleira "Para pais" (proposta Família, #32: os cursos para pais saem do Kids).
   */
  forParents?: boolean
}

/** O que Meus cursos traz de cada curso para o Aprender: as aulas feitas e onde continuar. */
export interface LearnCourseStudy {
  courseId: string
  courseSlug: string
  progress: CourseProgress
  continueLessonId?: string | null
}

/**
 * Junta o catálogo com Meus cursos pelo ID imutável. Slugs podem mudar ou ser reutilizados.
 * `forParents` marca os cursos para pais do catálogo Kids.
 */
export function learnCoursesOf(
  catalog: readonly Omit<LearnCourse, 'progress'>[],
  mine: readonly LearnCourseStudy[],
  options: { forParents?: boolean } = {},
): LearnCourse[] {
  const byId = new Map(mine.map((course) => [course.courseId, course]))
  return catalog.map((course) => ({
    ...course,
    progress: byId.get(course.courseId)?.progress ?? null,
    continueLessonId: byId.get(course.courseId)?.continueLessonId ?? null,
    ...(options.forParents ? { forParents: true } : {}),
  }))
}

/** Os fatos do cartão vêm da coleção nativa, sem reaproveitar flags comerciais da conta. */
function studyCardFacts(study: MyCourseView | undefined) {
  return {
    hasAccess: study !== undefined,
    accessReason: study?.accessReason,
    milestones: study?.milestones ?? { completed: false, showcased: false },
    progress: study?.progress ?? null,
    continueLessonId: study?.continueLessonId ?? null,
  }
}

/** Une pelo UUID e conserva os cursos próprios que saíram da vitrine. */
export function studyCatalogCourses(
  catalog: readonly PublishedCourseMetadata[],
  mine: readonly MyCourseView[],
): LearnCourse[] {
  const byId = new Map(mine.map((course) => [course.courseId, course]))
  const result: LearnCourse[] = catalog.map((metadata) => {
    return {
      ...metadata,
      ...studyCardFacts(byId.get(metadata.courseId)),
    }
  })
  // O curso arquivado pode continuar disponível para quem o comprou.
  const publishedIds = new Set(catalog.map((course) => course.courseId))
  for (const study of mine) {
    if (publishedIds.has(study.courseId)) continue
    result.push({
      courseId: study.courseId,
      courseSlug: study.courseSlug,
      title: study.title,
      subtitle: study.subtitle,
      coverImageUrl: study.coverImageUrl,
      level: study.level,
      track: study.track,
      ...studyCardFacts(study),
    })
  }
  return result
}

/** Acrescenta os cursos para pais depois dos da vitrine adulta, sem repetir curso. */
export function withParentCourses(
  courses: readonly LearnCourse[],
  parents: readonly LearnCourse[],
): LearnCourse[] {
  const ids = new Set(courses.map((course) => course.courseId))
  return [...courses, ...parents.filter((course) => !ids.has(course.courseId))]
}

/** A prateleira "Para pais": os cursos para pais, na ordem do catálogo. */
export function parentShelf(courses: readonly LearnCourse[]): LearnCourse[] {
  return courses.filter((course) => course.forParents === true)
}

/** Um curso salvo em "Minha lista" (`GET /members/courses/saved`, contrato do core). */
export type SavedCourseRef = Pick<SavedCourseView, 'courseId'>

/**
 * As abas do Aprender (prancha Fam-Aprender), na URL como `?aba=`: todas as trilhas e Minha lista.
 * Sem aba (ou desconhecida) = todas.
 */
export type LearnTab = 'todas' | 'minha-lista'

export function readLearnTab(value: string | null | undefined): LearnTab {
  return value === 'minha-lista' ? value : 'todas'
}

/**
 * "Continue assistindo": os cursos da pessoa já começados e não concluídos, com acesso e sem a
 * trava da Jornada (curso travado não se continua). A ordem é a do catálogo.
 */
export function continueWatching(courses: readonly LearnCourse[]): LearnCourse[] {
  return courses.filter(
    (course) =>
      course.hasAccess &&
      ((course.progress?.completedLessons ?? 0) > 0 || !!course.continueLessonId) &&
      !isCourseDone(course),
  )
}

/**
 * "Minha lista": os salvos na ordem da lista (o mais novo primeiro, como o servidor devolve),
 * casados pelo `courseId` com o catálogo. Salvo que o catálogo não mostra mais fica de fora.
 */
export function savedShelf(
  saved: readonly SavedCourseRef[],
  courses: readonly LearnCourse[],
): LearnCourse[] {
  const byId = new Map(courses.map((course) => [course.courseId, course]))
  return saved.flatMap((ref) => {
    const course = byId.get(ref.courseId)
    return course ? [course] : []
  })
}

/** O estado que o cartão da prateleira mostra. */
export type ShelfCourseState = 'locked' | 'done' | 'progress' | 'start'

export function shelfCourseState(course: LearnCourse): ShelfCourseState {
  if (!course.hasAccess) return 'locked'
  if (isCourseDone(course)) return 'done'
  if ((course.progress?.completedLessons ?? 0) > 0 || course.continueLessonId) return 'progress'
  return 'start'
}

/** Uma trilha no cartão de "Trilhas para você" (prancha Fam-Aprender). */
export type BandTrackCard = {
  id: string
  name: string
  objective: string
  areaSlug: string | null
  /** `null` = trilha livre (para todas as idades). */
  ageBand: AgeBand | null
  done: number
  total: number
  /** O que a trilha tem (para dizer "cursos", "atividades" ou "itens"). */
  kinds: readonly LearnerTrackItemView['kind'][]
}

/**
 * Como chamar os itens de uma trilha: "curso(s)" quando todos são cursos, "atividade(s)" quando
 * todos são atividades e "item(ns)" quando a trilha mistura os dois.
 */
export function trackItemsNoun(
  kinds: readonly LearnerTrackItemView['kind'][],
  count: number,
): string {
  const one = count === 1
  const all = new Set(kinds)
  if (all.size === 1 && all.has('activity')) return one ? 'atividade' : 'atividades'
  if (all.size > 1) return one ? 'item' : 'itens'
  return one ? 'curso' : 'cursos'
}

/**
 * As trilhas do adulto (trilhas por faixa, U2): as da faixa Realizador e as livres, da leitura de
 * trilhas do members, uma vez cada e na ordem dela. A trilha sem item não vira cartão.
 */
export function bandTrackCards(view: LearnerTracksView | null): BandTrackCard[] {
  if (!view) return []
  const seen = new Set<string>()
  return [...view.official, ...view.free].flatMap((track) => {
    if (track.total === 0 || seen.has(track.id)) return []
    seen.add(track.id)
    return [
      {
        id: track.id,
        name: track.name,
        objective: track.objective,
        areaSlug: track.areaSlug,
        ageBand: track.ageBand,
        done: track.done,
        total: track.total,
        kinds: track.items.map((item) => item.kind),
      },
    ]
  })
}

/** O que o "Continuar" do Início lê de cada curso de Meus cursos. */
export interface ContinueCourseInput {
  courseSlug: string
  continueLessonId: string | null
  progress: { completedLessons: number; totalLessons: number }
}

function continueState(course: ContinueCourseInput): 'continue' | 'start' | null {
  const { completedLessons, totalLessons } = course.progress
  if (totalLessons === 0 || completedLessons >= totalLessons) return null
  return course.continueLessonId !== null || completedLessons > 0 ? 'continue' : 'start'
}

/**
 * O próximo curso do Início (lote FC1, 07/12/2026: sem a Jornada). Segue a ORDEM DAS TRILHAS do
 * adulto (as da faixa Realizador e as livres, na ordem da leitura do members): o primeiro item
 * curso ainda não feito que a pessoa tem. Sem trilha (ou sem curso dela entre os da pessoa), o
 * continuar de sempre: o primeiro curso em andamento, senão o primeiro a começar. Curso concluído
 * ou sem aulas não é alvo.
 */
export function nextTrackCourse<T extends ContinueCourseInput>(
  view: LearnerTracksView | null,
  courses: readonly T[],
): T | null {
  if (view) {
    const bySlug = new Map(courses.map((course) => [course.courseSlug, course]))
    for (const track of [...view.official, ...view.free]) {
      for (const item of track.items) {
        if (item.done || item.kind !== 'course' || !item.slug) continue
        const course = bySlug.get(item.slug)
        if (course && continueState(course)) return course
      }
    }
  }
  return (
    courses.find((course) => continueState(course) === 'continue') ??
    courses.find((course) => continueState(course) === 'start') ??
    null
  )
}
