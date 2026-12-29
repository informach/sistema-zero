import { timingSafeEqual } from 'node:crypto'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  INSTITUTION_LINKS_HEADER,
  type InstitutionKind,
  isInstitutionWallStaffRole,
  parseInstitutionLinksHeader,
} from '@sistemazero/core/institutions'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import type { Actor } from '../../application/access/access-resolution.service'
import { AccessDeniedError, KidsOnlyError, NotWallStaffError } from '../../domain/hub-errors'

/**
 * Papéis com acesso ao painel admin. O RBAC REAL é do gateway (JWT + `authorize.roles`);
 * aqui conferimos os headers `X-Auth-User-*` confiáveis injetados pelo gateway — defesa
 * em profundidade (o serviço nunca deve ser exposto direto, só atrás do gateway).
 */
const ADMIN_ROLES = new Set(['superadmin', 'admin', 'staff'])

/**
 * Garante que a requisição vem de um admin/staff ativo. Desligada (`requireAdminEnabled=false`,
 * dev fora do gateway) → passa direto. Espelha o `requireAdmin` do members/catalog.
 */
export function requireAdmin(
  headers: Record<string, string | undefined>,
  requireAdminEnabled: boolean,
): void {
  if (!requireAdminEnabled) return
  const role = headers['x-auth-user-role']
  if (!role) throw new UnauthorizedError('Autenticação necessária')
  // O gateway SEMPRE injeta `x-auth-user-status=active`; a AUSÊNCIA indica chamada
  // que não passou pela borda → trata como inativo (espelha o members).
  if (headers['x-auth-user-status'] !== 'active') throw new ForbiddenError('Conta inativa')
  if (!ADMIN_ROLES.has(role)) throw new ForbiddenError('Permissão insuficiente')
}

/**
 * Equipe interna (superadmin/admin/staff): bypass de acesso E de pré-moderação na
 * comunidade. O header `x-auth-user-role` é confiável pelo mesmo motivo do
 * `x-auth-user-id`: o gateway o injeta após verificar o JWT (e o `x-internal-token`
 * prova a origem). Espelha o `isPrivilegedActor` do members.
 */
const PRIVILEGED_ROLES = new Set(['superadmin', 'admin', 'staff'])

/**
 * Requisição vem de equipe interna ATIVA? Exige `x-auth-user-status=active` (o gateway
 * sempre o injeta; ausência = não passou pela borda → sem bypass de privilégio).
 */
export function isPrivilegedActor(headers: Record<string, string | undefined>): boolean {
  const role = headers['x-auth-user-role']
  return (
    headers['x-auth-user-status'] === 'active' && role !== undefined && PRIVILEGED_ROLES.has(role)
  )
}

/** Papel do ator (de `x-auth-user-role`), ou `undefined`. */
export function actorRole(headers: Record<string, string | undefined>): string | undefined {
  return headers['x-auth-user-role']
}

/**
 * Identidade confiável do usuário. O gateway VERIFICA o JWT e injeta `x-auth-user-id`
 * (removendo qualquer um de entrada — anti-spoof), então o serviço só lê o header.
 * Em dev/local sem gateway, passe o header manualmente. Ausente → 401.
 */
export function resolveUserId(headers: Record<string, string | undefined>): string {
  const id = headers['x-auth-user-id']
  if (!id || id.trim().length === 0) {
    throw new UnauthorizedError('Identidade ausente (x-auth-user-id)')
  }
  return id
}

/**
 * Conta do responsável para resolver o ACESSO (matrícula). Em sessão de PERFIL o
 * gateway injeta `x-auth-account-id` (a conta) além do `x-auth-user-id` (o perfil,
 * usado p/ AUTORIA). Ausente → cai no `x-auth-user-id` (a conta É o id), compat.
 */
export function resolveAccountId(headers: Record<string, string | undefined>): string {
  const account = headers['x-auth-account-id']
  if (account && account.trim().length > 0) return account.trim()
  return resolveUserId(headers)
}

/** Header de identidade pode chegar URI-encoded (acento → `headers.set` lança cru). */
function decodeIdentity(value: string | undefined): string | undefined {
  if (!value) return undefined
  if (!value.includes('%')) return value
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/**
 * Nome do AUTOR na sessão de PERFIL: o gateway injeta `x-auth-profile-name` (claim `pfl.name`, o
 * apelido/nome da CRIANÇA, projetado depois pelo Members). Fora dela o adulto não tem nome no
 * cabeçalho que sirva para publicar: o nome público dele é o apelido do Auth
 * (`AdultAuthorNames`), nunca o nome da conta. NUNCA vem do corpo.
 */
export function resolveDisplayName(headers: Record<string, string | undefined>): string {
  return decodeIdentity(headers['x-auth-profile-name'])?.trim() || 'Criador(a)'
}

/** Primeiro nome de quem MODERA (recado da equipe ao aluno), da conta da equipe. */
export function resolveStaffFirstName(headers: Record<string, string | undefined>): string {
  const full = (decodeIdentity(headers['x-auth-user-name']) ?? '').trim()
  return full.split(/\s+/)[0] || 'Equipe'
}

/**
 * Perfil do autor é PÚBLICO? Em sessão de perfil o gateway injeta `x-auth-profile-public`
 * ('true'/'false', da claim `pfl.pub`); ausente/`false` → privado. Snapshot no create.
 */
export function resolveProfilePublic(headers: Record<string, string | undefined>): boolean {
  return headers['x-auth-profile-public'] === 'true'
}

/** Monta o ator confiável a partir dos headers `X-Auth-User-*` (gateway). */
export function resolveActor(headers: Record<string, string | undefined>): Actor {
  const learningActor = resolveLearningActor(headers)
  return {
    ...(learningActor ? { learningActor } : {}),
    kidsContext: Boolean(headers['x-auth-kids-context'] || headers['x-auth-profile-name']),
    userId: resolveUserId(headers),
    accountId: resolveAccountId(headers),
    displayName: resolveDisplayName(headers),
    profilePublic: resolveProfilePublic(headers),
    role: headers['x-auth-user-role'],
    status: headers['x-auth-user-status'],
    privileged: isPrivilegedActor(headers),
    // Lote 17: os vínculos vêm do token (a borda escreve o cabeçalho e remove o do navegador).
    institutions: parseInstitutionLinksHeader(headers[INSTITUTION_LINKS_HEADER]),
  }
}

/** O namespace vem do contexto autenticado, nunca da audiência de um curso ou igualdade de UUID. */
export function resolveLearningActor(headers: Record<string, string | undefined>) {
  if (headers['x-auth-desktop-device-id']) return undefined
  const context = headers[KIDS_IDENTITY_HEADERS.context]
  // Suporte na área da criança (09/12/2026): a sessão `support` lê como a criança. A sessão, a
  // guarda e a autorização são do Auth; a escrita é recusada antes (`assertSupportReadOnly`).
  const support = isSupportChildView(headers)
  if (headers['x-auth-impersonator-id'] && !support) return undefined
  const sessionExpiresAt = headers[SESSION_EXPIRATION_HEADER],
    userId = headers['x-auth-user-id']
  const parsed = LearningDeliveryActorSchema.safeParse(
    context === 'student' || support
      ? {
          kind: 'learner_profile',
          actor: {
            userId: headers['x-auth-account-id'],
            profileId: userId,
            sessionId: headers[KIDS_IDENTITY_HEADERS.sessionId],
          },
          sessionExpiresAt,
        }
      : context || headers['x-auth-account-id']
        ? null
        : {
            kind: 'adult_account',
            accountId: userId,
            sessionId: headers[REGULAR_SESSION_HEADER],
            sessionExpiresAt,
          },
  )
  return parsed.success ? parsed.data : undefined
}

/**
 * Sessão de perfil Kids (lote 17, `GET /hub/my-walls`): `x-auth-account-id` com
 * `x-auth-kids-context: student`, ou a equipe num perfil da própria conta. O resto: 403 `KIDS_ONLY`.
 */
export function assertKidsProfileSession(headers: Record<string, string | undefined>): void {
  const profileSession = Boolean(headers['x-auth-account-id']?.trim())
  const student = headers['x-auth-kids-context'] === 'student' || isSupportChildView(headers)
  if (profileSession && (student || isPrivilegedActor(headers))) return
  throw new KidsOnlyError()
}

/**
 * Quem cuida do mural da instituição (lote 17, seção 5.2): conta ATIVA, sem sessão de perfil, sem
 * Kids, sem computador da escola e sem suporte; com o vínculo daquela instituição num papel de
 * `INSTITUTION_WALL_STAFF_ROLES` (escola: gestão, coordenação, professor; clínica e parceira:
 * coordenação). O vínculo é o do token (até 15 min), sem conferir na hora no auth: esconder volta
 * pelo recurso. Fora disso, 403 `NOT_WALL_STAFF`.
 */
export function institutionWallStaff(
  headers: Record<string, string | undefined>,
  institutionId: string,
): { userId: string; kind: InstitutionKind } {
  const userId = headers['x-auth-user-id']?.trim()
  if (
    !userId ||
    headers['x-auth-user-status'] !== 'active' ||
    headers['x-auth-account-id'] ||
    headers['x-auth-kids-context'] ||
    headers['x-auth-desktop-device-id'] ||
    headers['x-auth-impersonator-id']
  )
    throw new NotWallStaffError()
  const id = institutionId.toLowerCase()
  const link = parseInstitutionLinksHeader(headers[INSTITUTION_LINKS_HEADER]).find(
    (claim) =>
      claim.i === id && claim.r !== 'aluno' && isInstitutionWallStaffRole(claim.k, claim.r),
  )
  if (!link) throw new NotWallStaffError()
  return { userId, kind: link.k }
}

/** Comparação em tempo constante (evita timing attack no token interno). */
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

/**
 * Defesa em profundidade: confirma que a chamada veio do gateway. O gateway injeta
 * `x-internal-token` (header-inject, sobrescrevendo qualquer valor do cliente); o
 * hub o exige nas rotas do aluno e admin.
 */
export function assertInternalCaller(
  provided: string | undefined,
  expected: string | undefined,
): void {
  if (!expected) {
    throw new UnauthorizedError('Chamada não autorizada (token interno ausente/inválido)')
  }
  if (!provided || !safeEqual(provided, expected)) {
    throw new UnauthorizedError('Chamada não autorizada (token interno ausente/inválido)')
  }
}

/**
 * Suporte na área da criança (09/12/2026): a sessão de suporte que olha a área de uma criança
 * (`x-auth-kids-context: support`, com o operador e fora do modo escrita). Só lê.
 */
export function isSupportChildView(headers: Record<string, string | undefined>): boolean {
  return (
    headers['x-auth-kids-context'] === 'support' &&
    Boolean(headers['x-auth-impersonator-id']?.trim()) &&
    headers['x-auth-impersonation-mode'] !== 'write'
  )
}

/**
 * A sessão de suporte na área da criança nunca grava no Hub: tudo o que não é GET ou HEAD é
 * recusado aqui, além da borda. Inclui o contexto `support` em modo escrita (que não lê).
 */
export function assertSupportReadOnly(method: string, headers: Record<string, string | undefined>) {
  if (headers['x-auth-kids-context'] !== 'support') return
  if (method === 'GET' || method === 'HEAD') {
    if (isSupportChildView(headers)) return
  }
  throw new AccessDeniedError('A sessão de suporte só pode ver a área da criança.')
}
