import type { LessonSetView } from '@sistemazero/core/lesson-sets'
import { type LessonSetRecord, lessonSetView } from '../../domain/lesson-sets/lesson-set'
import type { LessonSetRepository } from '../../domain/ports/lesson-set-repository.port'

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true })

/**
 * As vistas de vários conjuntos com três leituras (cursos, aulas dos cursos e estruturas), em vez
 * de uma ida ao banco por conjunto. Ordem: pelo nome do curso e pelo nome do conjunto (2.6).
 */
export async function loadLessonSetViews(
  repo: LessonSetRepository,
  sets: readonly LessonSetRecord[],
): Promise<LessonSetView[]> {
  if (sets.length === 0) return []
  const courseIds = [...new Set(sets.map((set) => set.courseId))]
  const lessonIds = [...new Set(sets.flatMap((set) => set.lessonIds))]
  const [courses, outline, sections] = await Promise.all([
    repo.coursesByIds(courseIds),
    repo.outline(courseIds),
    repo.sections(lessonIds),
  ])
  const courseById = new Map(courses.map((course) => [course.id, course]))
  const views = sets.flatMap((set) => {
    const course = courseById.get(set.courseId)
    if (!course) return [] // a FK em cascata apaga o conjunto com o curso
    return [
      lessonSetView(
        set,
        course,
        outline.filter((lesson) => lesson.courseId === course.id),
        sections,
      ),
    ]
  })
  return views.sort(
    (a, b) =>
      collator.compare(a.course.title, b.course.title) ||
      collator.compare(a.title, b.title) ||
      a.id.localeCompare(b.id),
  )
}
