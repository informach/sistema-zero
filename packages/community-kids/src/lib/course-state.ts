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
 * O curso do "Continuar" do Início. Com a leitura das trilhas, segue a ORDEM DA TRILHA: o primeiro
 * curso ainda não feito da trilha principal da faixa (`mainTrack`) que a criança tem. Sem trilha
 * (ou sem curso dela entre os da criança), o continuar de sempre: o primeiro curso em andamento,
 * senão o primeiro a começar. Curso concluído ou sem aulas não é alvo.
 */
export function pickContinueCourse<T extends CourseStateInput>(
  courses: readonly T[],
  tracks: LearnerTracksView | null,
): T | null {
  const main = tracks ? mainTrack(tracks) : null
  if (main) {
    const bySlug = new Map(courses.map((course) => [course.courseSlug, course]))
    for (const item of main.items) {
      if (item.done || item.kind !== 'course' || !item.slug) continue
      const course = bySlug.get(item.slug)
      if (course && ['continue', 'start'].includes(courseState(course))) return course
    }
  }
  return (
    courses.find((course) => courseState(course) === 'continue') ??
    courses.find((course) => courseState(course) === 'start') ??
    null
  )
}
