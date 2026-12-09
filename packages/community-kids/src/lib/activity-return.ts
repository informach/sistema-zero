import { type CourseBackTarget, resolveCourseBack } from './course-return'

const TRACK_ORIGIN = /^trilha-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Só os destinos de Aprender; o parâmetro nunca é um caminho livre. */
export function activityOrigin(from: string | undefined): string | undefined {
  if (from === 'inicio' || from === 'desafio') return from
  return from && TRACK_ORIGIN.test(from) ? from.toLowerCase() : undefined
}

export function activityBackTarget(libraryId: string, from: string | undefined): CourseBackTarget {
  const origin = activityOrigin(from)
  return origin
    ? resolveCourseBack(origin)
    : { href: `/bibliotecas/${encodeURIComponent(libraryId)}`, label: 'Atividades' }
}

export function activityAttemptHref(attemptId: string, from: string | undefined): string {
  const origin = activityOrigin(from)
  const path = `/bibliotecas/tentativa/${encodeURIComponent(attemptId)}`
  return origin ? `${path}?${new URLSearchParams({ de: origin })}` : path
}
