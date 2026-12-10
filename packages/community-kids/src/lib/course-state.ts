import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { mainTrack } from './band-tracks'

/**
 * O estado de um curso da criança no Início (lote FC1, 07/12/2026: sem a posição na Jornada).
 * A ordem dos cursos e o "continuar" saem daqui; o selo de publicação pendente é do detalhe do
 * curso (`lib/course-badge.ts`), porque só ele sabe se o curso tem o projeto do Mural.
 */
export type CourseState = 'continue' | 'start' | 'review' | 'content-unavailable'

export interface CourseStateInput {
  courseSlug: string
  continueLessonId: string | null
  progress: { completedLessons: number; totalLessons: number }
}

export function courseState(course: CourseStateInput): CourseState {
  if (course.progress.totalLessons === 0) return 'content-unavailable'
  if (course.progress.completedLessons >= course.progress.totalLessons) return 'review'
  return course.continueLessonId !== null || course.progress.completedLessons > 0
    ? 'continue'
    : 'start'
}

/** A ordem "ação primeiro" dos cursos fora das trilhas: em andamento, a começar, revisão, vazios. */
export const COURSE_STATE_RANK: Record<CourseState, number> = {
  continue: 0,
  start: 1,
  review: 2,
  'content-unavailable': 3,
}

/**
 * O curso do "Continuar" do Início (revisão do FC1): o que a criança já começou vem primeiro, e a
 * trilha principal da faixa (`mainTrack`) ordena — o curso da trilha em andamento, depois qualquer
 * outro em andamento, depois o próximo curso da trilha a começar, depois o primeiro a começar.
 * Curso concluído ou sem aulas não é alvo.
 */
export function pickContinueCourse<T extends CourseStateInput>(
  courses: readonly T[],
  tracks: LearnerTracksView | null,
): T | null {
  // O que a criança já começou vem primeiro ("Continue sua criação"); a trilha ordena: o curso da
  // trilha em andamento, depois qualquer outro em andamento, depois o próximo da trilha a começar.
  const main = tracks ? mainTrack(tracks) : null
  const bySlug = new Map(courses.map((course) => [course.courseSlug, course]))
  const inTrack = (main?.items ?? []).flatMap((item) => {
    if (item.done || item.kind !== 'course' || !item.slug) return []
    const course = bySlug.get(item.slug)
    return course ? [course] : []
  })
  const first = (list: readonly T[], state: 'continue' | 'start') =>
    list.find((course) => courseState(course) === state)
  return (
    first(inTrack, 'continue') ??
    first(courses, 'continue') ??
    first(inTrack, 'start') ??
    first(courses, 'start') ??
    null
  )
}
