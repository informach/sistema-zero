import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import type { SessionUser } from './types'

/**
 * A área dos pais do Família abre só com a sessão PRÓPRIA do responsável (o `sid` regular, a régua
 * única `readParentSession` do member-shell). A sessão de suporte não lê a área dos pais aqui: a
 * consulta da equipe continua pela área dos pais do Kids até ela também mudar de lugar.
 */
export function canViewParentArea(session: SessionUser | null | undefined): boolean {
  return parentSessionOf(session) !== null
}
