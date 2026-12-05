import type { PublishedTrack } from '@sistemazero/core/editorial'
import type { SavedCourseView } from '@sistemazero/core/learning-identity'
import { isCourseDone } from '@/lib/course-levels'
import type { CatalogCourseView, CourseProgress } from '@/lib/types'

/**
 * As prateleiras do Aprender (proposta Família 1.8, 04/12/2026), puras: quem decide acesso,
 * progresso e o que está salvo é o servidor (Members); aqui só se escolhe o que vai em cada uma.
 */
export type LearnCourse = CatalogCourseView & {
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
 * Junta o catálogo com Meus cursos (por `courseId`; o progresso também pelo slug, como sempre
 * foi). `forParents` marca os cursos para pais do catálogo Kids.
 */
export function learnCoursesOf(
  catalog: readonly CatalogCourseView[],
  mine: readonly LearnCourseStudy[],
  options: { forParents?: boolean } = {},
): LearnCourse[] {
  const bySlug = new Map(mine.map((course) => [course.courseSlug, course]))
  const byId = new Map(mine.map((course) => [course.courseId, course]))
  return catalog.map((course) => ({
    ...course,
    progress: bySlug.get(course.courseSlug)?.progress ?? null,
    continueLessonId: byId.get(course.courseId)?.continueLessonId ?? null,
    ...(options.forParents ? { forParents: true } : {}),
  }))
}

/** Acrescenta os cursos para pais depois dos da vitrine adulta, sem repetir curso. */
export function withParentCourses(
  courses: readonly LearnCourse[],
  parents: readonly LearnCourse[],
): LearnCourse[] {
  const ids = new Set(courses.map((course) => course.courseId))
  return [...courses, ...parents.filter((course) => !ids.has(course.courseId))]
}

/** Os cursos das trilhas 2D/3D: o curso para pais não é da escada de criação de jogos. */
export function trackCourses(courses: readonly LearnCourse[]): LearnCourse[] {
  return courses.filter((course) => !course.forParents)
}

/** A prateleira "Para pais": os cursos para pais, na ordem do catálogo. */
export function parentShelf(courses: readonly LearnCourse[]): LearnCourse[] {
  return courses.filter((course) => course.forParents === true)
}

/** Um curso salvo em "Minha lista" (`GET /members/courses/saved`, contrato do core). */
export type SavedCourseRef = Pick<SavedCourseView, 'courseId'>

/** As abas do Aprender, na URL como `?aba=`. Sem aba (ou desconhecida) = todas as trilhas. */
export type LearnTab = 'todas' | 'trilha-2d' | 'trilha-3d' | 'minha-lista'

export function readLearnTab(value: string | null | undefined): LearnTab {
  return value === 'trilha-2d' || value === 'trilha-3d' || value === 'minha-lista' ? value : 'todas'
}

/**
 * "Continue assistindo": os cursos da pessoa já começados e não concluídos, com acesso e sem a
 * trava da Jornada (curso travado não se continua). A ordem é a do catálogo.
 */
export function continueWatching(courses: readonly LearnCourse[]): LearnCourse[] {
  return courses.filter(
    (course) =>
      course.hasAccess &&
      course.careerLock?.locked !== true &&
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
export type ShelfCourseState = 'locked' | 'journey-locked' | 'done' | 'progress' | 'start'

export function shelfCourseState(course: LearnCourse): ShelfCourseState {
  if (!course.hasAccess) return 'locked'
  if (course.careerLock?.locked === true) return 'journey-locked'
  if (isCourseDone(course)) return 'done'
  if ((course.progress?.completedLessons ?? 0) > 0 || course.continueLessonId) return 'progress'
  return 'start'
}

/** Uma trilha editorial pronta para a prateleira: os cursos já casados com o catálogo. */
export type EditorialShelf = {
  id: string
  name: string
  objective: string
  featured: boolean
  courses: LearnCourse[]
}

/**
 * As trilhas editoriais do Aprender (proposta Família: "Trilhas referenciam cursos; um curso
 * mantém ID, conteúdo, matrícula, autoria e progresso próprios"). Cada curso da trilha é o MESMO
 * do catálogo, casado pelo `courseId` e na ordem sugerida pela autoria; curso que o catálogo
 * desta pessoa não mostra fica de fora ("vitrine mostra somente o que pode ser utilizado"), e
 * trilha sem curso não vira prateleira. Destacadas primeiro, sem mudar a ordem entre as demais.
 */
export function editorialShelves(
  tracks: readonly PublishedTrack[],
  courses: readonly LearnCourse[],
): EditorialShelf[] {
  const byId = new Map(courses.map((course) => [course.courseId, course]))
  const shelves = tracks.flatMap((track) => {
    const matched = track.courses.flatMap((ref) => {
      const course = byId.get(ref.courseId)
      return course ? [course] : []
    })
    if (matched.length === 0) return []
    return [
      {
        id: track.id,
        name: track.name,
        objective: track.objective,
        featured: track.featured,
        courses: matched,
      },
    ]
  })
  return [
    ...shelves.filter((shelf) => shelf.featured),
    ...shelves.filter((shelf) => !shelf.featured),
  ]
}
