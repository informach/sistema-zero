import {
  INSTITUTION_KINDS,
  INSTITUTION_STAFF_ROLES,
  INVITATION_PUBLIC_STATES,
  type InvitationPublicView,
  maskInvitationEmail,
  normalizeInvitationEmail,
} from '@sistemazero/core/institutions'
import { INSTITUTION_AREA_PATH } from './institution-area'

/**
 * As réguas puras da página de aceite do convite para trabalhar numa instituição
 * (`/convite/instituicao?token=`; Famílias e Escolas, lote 11). Contrato em
 * `docs/familias-e-escolas/contratos/lote-11-api.md`; tipos e vocabulário em
 * `@sistemazero/core/institutions`.
 */

/** O que a página consegue saber do convite antes de mostrar qualquer coisa (lido no servidor). */
export type InvitationRead =
  | { kind: 'ok'; invitation: InvitationPublicView }
  | { kind: 'not-found' }
  | { kind: 'rate-limited' }
  | { kind: 'unavailable' }

/** O endereço da página com o token (o "voltar" do login leva a ela). */
export const INVITATION_PAGE = '/convite/instituicao'

export function invitationPagePath(token: string): string {
  return `${INVITATION_PAGE}?token=${encodeURIComponent(token)}`
}

/**
 * Forma do token do e-mail (o serviço gera 43 caracteres base64url). A régua daqui é folgada de
 * propósito: quem decide se o convite existe é o serviço; ela só barra lixo antes do gateway.
 */
export function isInvitationToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{16,128}$/.test(value)
}

/** O convite chegou no formato do contrato? (Fora dele, a página diz que não conseguiu abrir.) */
export function isInvitationPublicView(value: unknown): value is InvitationPublicView {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.institutionName === 'string' &&
    v.institutionName.trim() !== '' &&
    typeof v.emailHint === 'string' &&
    (INSTITUTION_KINDS as readonly unknown[]).includes(v.institutionKind) &&
    (INSTITUTION_STAFF_ROLES as readonly unknown[]).includes(v.role) &&
    (INVITATION_PUBLIC_STATES as readonly unknown[]).includes(v.state)
  )
}

/**
 * O e-mail da sessão é o do convite? A página só tem a dica mascarada (`pa***@exemplo.com.br`);
 * mascarar o e-mail da sessão pela MESMA régua do core e comparar diz se é outro e-mail com
 * certeza. Igual não prova que é o mesmo (dois e-mails podem dar a mesma dica): quem confere de
 * verdade é o aceite, no serviço.
 */
export function emailMatchesHint(email: string, hint: string): boolean {
  const normalized = normalizeInvitationEmail(email)
  if (!normalized) return false
  return maskInvitationEmail(normalized) === hint.trim().toLowerCase()
}

/**
 * Para onde o login volta depois de entrar (`/login?voltar=`). Só caminhos internos desta página:
 * nada de outro site, `//`, barra invertida ou caractere de controle, e só os prefixos da lista
 * (o convite e, desde o lote 19, a área das instituições: `/instituicao` exato, `/instituicao/…`
 * e `/instituicao?…`, nunca `/instituicaoX`), para o "voltar" não virar atalho para outra rota.
 */
const RETURN_PREFIXES = [
  `${INVITATION_PAGE}?`,
  `${INVITATION_PAGE}/`,
  `${INSTITUTION_AREA_PATH}/`,
  `${INSTITUTION_AREA_PATH}?`,
] as const
const RETURN_EXACT: readonly string[] = [INSTITUTION_AREA_PATH]

export function safeReturnPath(raw: string | null | undefined): string | null {
  if (!raw || raw.length > 512) return null
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return null
  // biome-ignore lint/suspicious/noControlCharactersInRegex: a régua recusa caractere de controle
  if (/[\u0000-\u001f\u007f]/.test(raw)) return null
  let url: URL
  try {
    url = new URL(raw, 'https://comunidade.invalid')
  } catch {
    return null
  }
  if (url.origin !== 'https://comunidade.invalid') return null
  const path = `${url.pathname}${url.search}`
  return RETURN_EXACT.includes(path) || RETURN_PREFIXES.some((prefix) => path.startsWith(prefix))
    ? path
    : null
}

/** O login que volta para o convite. */
export function loginForInvitation(token: string): string {
  return `/login?voltar=${encodeURIComponent(invitationPagePath(token))}`
}
