import type { KidsSessionClaim } from '@sistemazero/core/security'
import {
  requestedStudyDestination,
  safeStudyDestination,
} from '@sistemazero/member-shell/lib/study-access'

export { requestedStudyDestination }

/**
 * Para onde cada entrada leva. Puro e testável: as páginas de login só leem daqui. Os destinos
 * aceitos são sempre INTERNOS; um `next` estranho cai no padrão em silêncio, como o
 * `safeStudyDestination` da criança. A entrada do responsável saiu do Kids (proposta Família #32,
 * fase 1): o cartão "Eu sou responsável" leva ao login do Sistema Zero Família.
 */

/** `/login` com sessão válida não pede a escolha de novo: a criança vai para a área dela. */
export function entryRedirect(
  session: { kids?: KidsSessionClaim | null; act?: unknown } | null,
  next: string | string[] | null | undefined,
): string | null {
  if (session?.kids?.kind === 'student') return safeStudyDestination(next ?? null)
  return session?.act ? '/' : null
}

/** O cartão da criança em `/login` leva o `next` adiante, só com o que a área dela aceita. */
export function entryLinks(next: string | string[] | null | undefined): { student: string } {
  const study = requestedStudyDestination(next)
  return { student: study ? `/login/aluno?next=${encodeURIComponent(study)}` : '/login/aluno' }
}
