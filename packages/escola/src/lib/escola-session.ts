import {
  type InstitutionLinkClaim,
  isSchoolStaffRole,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { AccessVerdict } from '@sistemazero/member-shell/server/session'
import { type EscolaSection, escolaHome, sectionAllowed, sectionHref } from './escola-menu'
import { escolaLoginHref } from './escola-next'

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
  | { state: 'unavailable' }
  | { state: 'denied'; reason: EscolaDeniedReason }
  | { state: 'ok'; user: SessionUser; link: EscolaLink }

export function escolaAccessOf(user: SessionUser | null): EscolaAccess {
  if (!user) return { state: 'anonymous' }
  if (user.app !== 'escola' || user.act || user.activeProfile || user.kids)
    return { state: 'denied', reason: 'outro-app' }
  const link = escolaLinkOf(user.institutions)
  return link ? { state: 'ok', user, link } : { state: 'denied', reason: 'sem-vinculo' }
}

/** O que o portão lê da sessão: os cookies e a verificação ESTRITA do access. */
export interface EscolaSessionReader {
  getAccessToken(): Promise<string | null>
  getRefreshToken(): Promise<string | null>
  verifyAccessTokenLocally(token: string): Promise<AccessVerdict>
}

/**
 * Quem está no app, pela verificação ESTRITA do access (assinatura e validade). O `getSession` do
 * member-shell aceita o token vencido para exibição, e o portão decidiria pelas claims velhas
 * (`app`, `inst`) quando o proxy não consegue renovar (Auth fora do ar). Token vencido aqui vira
 * `unavailable`: a tela diz, em texto, que o acesso não pôde ser confirmado, sem mandar ao login
 * (que voltaria para cá). Token que não confere é como não ter sessão.
 */
export async function readEscolaAccessFrom(session: EscolaSessionReader): Promise<EscolaAccess> {
  const access = await session.getAccessToken()
  const refresh = await session.getRefreshToken()
  if (!access || !refresh) return { state: 'anonymous' }
  const verdict = await session.verifyAccessTokenLocally(access)
  if (verdict.ok) return escolaAccessOf(verdict.user)
  return verdict.expired || verdict.unavailable ? { state: 'unavailable' } : { state: 'anonymous' }
}

export type EscolaSectionGate =
  | { kind: 'redirect'; to: string }
  | { kind: 'blocked' }
  | { kind: 'ok'; access: Extract<EscolaAccess, { state: 'ok' }> }

/**
 * A régua de cada página: sem sessão, o login com a área em `next` (volta para cá depois de
 * entrar); sessão recusada ou não confirmada fica na tela do layout; área de outra função volta
 * para a primeira tela do papel. A4: a página dentro da área (o curso e a aula) manda o próprio
 * endereço em `next`; o login confere de novo (`safeEscolaNext`).
 */
export function sectionGate(
  access: EscolaAccess,
  section: EscolaSection,
  next: string = sectionHref(section),
): EscolaSectionGate {
  if (access.state === 'anonymous') return { kind: 'redirect', to: escolaLoginHref(next) }
  if (access.state !== 'ok') return { kind: 'blocked' }
  if (!sectionAllowed(access.link.role, section))
    return { kind: 'redirect', to: escolaHome(access.link.role) }
  return { kind: 'ok', access }
}
