import { bandTrackCourseAudience } from '@sistemazero/core/band-tracks'
import type { CourseView } from './types'

/** Um curso que o editor da trilha oferece para acrescentar (Faixas e trilhas › Editar trilha). */
export interface TrackCourseOption {
  courseId: string
  title: string
  status: 'draft' | 'published' | 'archived'
}

type CourseCandidate = Pick<
  CourseView,
  'id' | 'title' | 'status' | 'audience' | 'modality' | 'learner'
>
type CoursePageRequest = {
  audience: 'kids' | 'adult'
  learner?: 'parents'
  limit: number
  offset: number
}

/** Percorre páginas da fonte, preservando os IDs dos cursos parentais já cadastrados. */
export async function loadTrackCourseOptions(
  audience: 'kids' | 'adult',
  read: (request: CoursePageRequest) => Promise<{ items: CourseCandidate[]; total: number }>,
): Promise<TrackCourseOption[]> {
  const options = new Map<string, TrackCourseOption>()
  const sources: Pick<CoursePageRequest, 'audience' | 'learner'>[] =
    audience === 'adult'
      ? [{ audience: 'adult' }, { audience: 'kids', learner: 'parents' }]
      : [{ audience: 'kids' }]
  for (const source of sources) {
    let offset = 0
    let total: number | null = null
    do {
      const page = await read({ ...source, limit: 100, offset })
      if (!Number.isSafeInteger(page.total) || page.total < 0 || !Array.isArray(page.items))
        throw new Error('Não foi possível conferir o acervo de cursos.')
      total ??= page.total
      if (page.items.length === 0 && offset < total)
        throw new Error('A lista de cursos ficou incompleta. Recarregue para tentar novamente.')
      for (const course of page.items) {
        if (
          (course.modality ?? 'recorded') !== 'recorded' ||
          bandTrackCourseAudience(course) !== audience
        )
          continue
        if (
          course.status !== 'published' &&
          course.status !== 'draft' &&
          course.status !== 'archived'
        )
          throw new Error('O estado de um curso não pôde ser conferido.')
        options.set(course.id, { courseId: course.id, title: course.title, status: course.status })
      }
      // Avança pelos registros da fonte, não pelo subconjunto já filtrado para a trilha.
      offset += page.items.length
    } while (offset < total)
  }
  return [...options.values()].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
}
