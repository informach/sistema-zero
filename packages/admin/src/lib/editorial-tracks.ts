import type { EditorialTrackStats } from '@sistemazero/core/editorial'

export interface TrackCourseOption {
  courseId: string
  title: string
  status: 'draft' | 'published' | 'archived'
}

/** O que a família vê da lista: só os publicados, na ordem; o resto conta como escondido. */
export function trackPreview(courses: readonly TrackCourseOption[]): {
  visible: TrackCourseOption[]
  hidden: number
} {
  const visible = courses.filter((course) => course.status === 'published')
  return { visible, hidden: courses.length - visible.length }
}

function countLabel(value: number | null): string {
  return value === null ? 'menos de 10' : String(value)
}

/**
 * A linha dos números da trilha. Conta cada aluno (uma conta adulta ou uma criança); abaixo de
 * 10, o número não aparece.
 */
export function trackStatsLine(stats: EditorialTrackStats, audience: 'kids' | 'adult'): string {
  const who = audience === 'kids' ? 'crianças' : 'pessoas'
  return `Começaram: ${countLabel(stats.started)} ${who} · Seguiram para outro curso da trilha: ${countLabel(stats.continued)}`
}
