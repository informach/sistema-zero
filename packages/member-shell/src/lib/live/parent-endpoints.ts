/**
 * Os endereços das oficinas na área do responsável. A área dos pais mora no Sistema Zero Família
 * (proposta Família 1.6): o catálogo, a escolha da criança e a autorização da gravação vão ao BFF
 * `/api/familia/live/*` e a lista das crianças ao diretório da família.
 */
export const PARENT_LIVE_BASE = '/api/familia/live'
export const PARENT_LIVE_ENROLLMENTS = `${PARENT_LIVE_BASE}/enrollments`
export const PARENT_LEARNERS_PATH = '/api/familia/learners'
export const PARENT_NEW_CHILD_HREF = '/minha-familia/nova-crianca'

export function parentLiveEnrollmentPath(
  enrollmentId: string,
  action: 'assign' | 'recording-consent' | 'home-copy',
): string {
  return `${PARENT_LIVE_ENROLLMENTS}/${encodeURIComponent(enrollmentId)}/${action}`
}
