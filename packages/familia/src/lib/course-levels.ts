import type { CourseLevelSlug, CourseTrack } from './types'

/**
 * O eixo (2D ou 3D) e o nível do catálogo, só como rótulo do curso ("Jogos 2D · Iniciante"), o
 * concluído e a saudação. Puro, sem React. A escada 2D/3D era a Jornada, que saiu com as trilhas por
 * faixa (U2): as trilhas são as da faixa Realizador.
 */

const LEVEL_LABELS: Record<CourseLevelSlug, string> = {
  'primeiros-passos': 'Primeiros passos',
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
  lenda: 'Extra',
}

const TRACK_LABELS: Record<CourseTrack, string> = { '2d': 'Jogos 2D', '3d': 'Jogos 3D' }

/** Curso sem eixo (members antigo) é 2D, como no contrato. */
function trackOf(course: { track?: CourseTrack | null }): CourseTrack {
  return course.track ?? '2d'
}

/** Curso sem nível (members antigo) entra como Iniciante. */
function levelOf(course: { level?: CourseLevelSlug | null }): CourseLevelSlug {
  return course.level ?? 'iniciante'
}

function levelLabel(level: CourseLevelSlug): string {
  return LEVEL_LABELS[level]
}

function trackLabel(track: CourseTrack): string {
  return TRACK_LABELS[track]
}

/** O sobretítulo do curso para pais: ele não pertence à escada 2D/3D da criação de jogos. */
// "Pais" não aparece na tela (redesenho de 12/12/2026): o curso é para quem está lendo.
export const PARENTS_COURSE_KICKER = 'Curso para você'

/**
 * "Jogos 2D · Iniciante", o sobretítulo dos cards de curso. O curso para pais (catálogo Kids,
 * `learner: parents`) diz só "Curso para pais": o eixo e o nível são da criação de jogos.
 */
export function courseKicker(course: {
  track?: CourseTrack | null
  level?: CourseLevelSlug | null
  forParents?: boolean
}): string {
  if (course.forParents) return PARENTS_COURSE_KICKER
  return `${trackLabel(trackOf(course))} · ${levelLabel(levelOf(course))}`
}

/**
 * Concluído pelo marco permanente OU por todas as aulas feitas: o marco não regride quando a
 * autora publica uma aula nova, e o progresso cobre o members que ainda não grava o marco.
 */
export function isCourseDone(course: {
  milestones?: { completed: boolean } | null
  progress?: { completedLessons: number; totalLessons: number } | null
}): boolean {
  if (course.milestones?.completed) return true
  const progress = course.progress
  return Boolean(
    progress && progress.totalLessons > 0 && progress.completedLessons >= progress.totalLessons,
  )
}

/** "Bom dia", "Boa tarde" ou "Boa noite" pela hora de São Paulo. */
export function greetingFor(date: Date): 'Bom dia' | 'Boa tarde' | 'Boa noite' {
  const hour = Number(
    new Intl.DateTimeFormat('pt-BR', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: 'America/Sao_Paulo',
    }).format(date),
  )
  if (hour >= 5 && hour < 12) return 'Bom dia'
  if (hour >= 12 && hour < 18) return 'Boa tarde'
  return 'Boa noite'
}
