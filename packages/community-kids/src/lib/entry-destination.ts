import type { KidsSessionClaim } from '@sistemazero/core/security'
import {
  requestedStudyDestination,
  safeStudyDestination,
} from '@sistemazero/member-shell/lib/study-access'

export { requestedStudyDestination }

/** Só uma sessão ativa pode pular a entrada e seguir para o destino interno. */
export function entryRedirect(
  session: { kids?: KidsSessionClaim | null; act?: unknown } | null,
  next: string | string[] | null | undefined,
): string | null {
  if (session?.kids?.kind === 'student') return safeStudyDestination(next ?? null)
  return session?.act ? '/' : null
}
