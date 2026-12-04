import { timingSafeEqual } from 'node:crypto'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import type { Actor } from '../../application/actor'

/**
 * Papéis da EQUIPE com acesso ao help desk. O RBAC REAL é do gateway (JWT +
 * `authorize.roles`); aqui conferimos os headers `X-Auth-User-*` confiáveis
 * injetados pelo gateway — defesa em profundidade (o serviço nunca deve ser
 * exposto direto, só atrás do gateway). FAIL-CLOSED: header ausente = chamada
 * que não passou pela borda.
 */
const STAFF_ROLES = new Set(['superadmin', 'admin', 'staff'])
/** P1-14: casos protegidos (privacidade e denúncia) só para admin e superadmin. */
const PROTECTED_READER_ROLES = new Set(['superadmin', 'admin'])

/** Garante que a requisição vem de equipe ATIVA (staff+). */
export function requireStaff(
  headers: Record<string, string | undefined>,
  requireStaffEnabled: boolean,
): void {
  if (!requireStaffEnabled) return
  const role = headers['x-auth-user-role']
  if (!role) throw new UnauthorizedError('Autenticação necessária')
  if (headers['x-auth-user-status'] !== 'active') throw new ForbiddenError('Conta inativa')
  if (!STAFF_ROLES.has(role)) throw new ForbiddenError('Permissão insuficiente')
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
 * Identidade confiável do usuário. O gateway VERIFICA o JWT e injeta
 * `x-auth-user-id` (removendo qualquer um de entrada — anti-spoof). Ausente → 401.
 */
export function resolveUserId(headers: Record<string, string | undefined>): string {
  const id = headers['x-auth-user-id']
  if (!id || id.trim().length === 0) {
    throw new UnauthorizedError('Identidade ausente (x-auth-user-id)')
  }
  return id
}

/** Primeiro nome do membro da equipe (snapshot em autoria/atribuição). */
export function resolveDisplayName(headers: Record<string, string | undefined>): string {
  const full = (decodeIdentity(headers['x-auth-user-name']) ?? '').trim()
  const first = full.split(/\s+/)[0] ?? ''
  return first || 'Equipe'
}

/** Monta o ator confiável a partir dos headers `X-Auth-User-*` (gateway). */
export function resolveActor(headers: Record<string, string | undefined>): Actor {
  return {
    userId: resolveUserId(headers),
    displayName: resolveDisplayName(headers),
    role: headers['x-auth-user-role'],
    status: headers['x-auth-user-status'],
    regularSessionId: headers['x-auth-regular-session-id'],
    sessionExpiresAt: headers['x-auth-session-expires-at'],
  }
}

/**
 * Resolve a identidade da conta que usa o portal. Sessões de perfil representam
 * uma criança (`x-auth-account-id` presente) e são bloqueadas explicitamente:
 * o helpdesk só pode ser aberto por um responsável em sua própria sessão.
 */
export function resolveCustomer(headers: Record<string, string | undefined>): {
  accountId: string
  email: string
  name: string | null
} {
  if (headers['x-auth-account-id']) {
    throw new ForbiddenError('O atendimento só pode ser acessado pela conta responsável')
  }
  const accountId = resolveUserId(headers)
  if (headers['x-auth-user-status'] !== 'active') {
    throw new ForbiddenError('Conta inativa')
  }
  const email = (decodeIdentity(headers['x-auth-user-email']) ?? '').trim().toLowerCase()
  if (!email) throw new UnauthorizedError('E-mail da identidade ausente')
  const name = (decodeIdentity(headers['x-auth-user-name']) ?? '').trim()
  return { accountId, email, name: name || null }
}

/** Comparação em tempo constante (evita timing attack no token interno). */
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

/**
 * Defesa em profundidade: confirma que a chamada veio do gateway. O gateway
 * injeta `x-internal-token` (header-inject, sobrescrevendo qualquer valor do
 * cliente); o helpdesk o exige em TODAS as rotas de negócio.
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
 * P1-14: quem olha a fila da equipe. Caso protegido só para admin/superadmin ativos (e o serviço
 * ainda exclui quem foi afastado do caso). Sem papel confiável, nunca lê protegido.
 */
export function resolveTicketViewer(headers: Record<string, string | undefined>): {
  userId: string
  canReadProtected: boolean
} {
  const role = headers['x-auth-user-role']
  return {
    userId: resolveUserId(headers),
    canReadProtected:
      headers['x-auth-user-status'] === 'active' &&
      role !== undefined &&
      PROTECTED_READER_ROLES.has(role),
  }
}

/**
 * P1-14: a criança, na própria sessão de estudo, abre só o relato protegido. O dono do caso é o
 * perfil (nunca a conta responsável, que pode ser a pessoa relatada). Sessão de suporte não relata.
 */
export function resolveLearner(headers: Record<string, string | undefined>): { profileId: string } {
  if (headers['x-auth-kids-context'] !== 'student' || !headers['x-auth-account-id'])
    throw new ForbiddenError('Este relato é feito pela criança, na sessão de estudo.')
  if (headers['x-auth-impersonator-id'])
    throw new ForbiddenError('A sessão de suporte não abre relatos pela criança.')
  if (headers['x-auth-user-status'] !== 'active') throw new ForbiddenError('Conta inativa')
  return { profileId: resolveUserId(headers) }
}
