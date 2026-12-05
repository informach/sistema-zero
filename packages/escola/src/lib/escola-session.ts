import {
  type InstitutionLinkClaim,
  isSchoolStaffRole,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'

/**
 * Quem pode usar o app Escola (A1). Puro: o layout, as páginas e o login decidem por aqui.
 *
 * - A sessão precisa ser do Escola (claim `app`, J4b). O Auth só abre essa sessão para quem tem
 *   vínculo de equipe ativo com uma escola e a encerra na renovação quando o vínculo acaba.
 *   Sessão de suporte, de perfil ou do Kids nunca é do Escola.
 * - A função vem do vínculo da sessão (claim `inst`): só os vínculos de equipe com escola
 *   (gestão, coordenação ou professor) contam.
 *
 * É o que a TELA mostra. Quem autoriza os dados é o serviço das escolas, que confere o vínculo no
 * banco a cada pedido (cabeçalho `x-auth-institutions` da borda).
 */
const ROLE_RANK: Record<SchoolStaffRole, number> = { gestao: 0, coordenacao: 1, professor: 2 }

export interface EscolaLink {
  institutionId: string
  role: SchoolStaffRole
}

/**
 * O vínculo que o app usa: o de maior alcance (gestão, depois coordenação, depois professor), como
 * o serviço faz na visão da unidade. No empate, o primeiro da claim. A troca entre escolas, para
 * quem trabalha em mais de uma, fica para depois.
 */
export function escolaLinkOf(
  links: readonly InstitutionLinkClaim[] | undefined,
): EscolaLink | null {
  let best: EscolaLink | null = null
  for (const link of links ?? []) {
    if (link.k !== 'escola' || !isSchoolStaffRole(link.r)) continue
    if (!best || ROLE_RANK[link.r] < ROLE_RANK[best.role])
      best = { institutionId: link.i, role: link.r }
  }
  return best
}

export type EscolaDeniedReason = 'outro-app' | 'sem-vinculo'

export type EscolaAccess =
  | { state: 'anonymous' }
  | { state: 'denied'; reason: EscolaDeniedReason }
  | { state: 'ok'; user: SessionUser; link: EscolaLink }

export function escolaAccessOf(user: SessionUser | null): EscolaAccess {
  if (!user) return { state: 'anonymous' }
  if (user.app !== 'escola' || user.act || user.activeProfile || user.kids)
    return { state: 'denied', reason: 'outro-app' }
  const link = escolaLinkOf(user.institutions)
  return link ? { state: 'ok', user, link } : { state: 'denied', reason: 'sem-vinculo' }
}
