import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { safeEqual } from '@sistemazero/core/security'
import type { StaffActor } from '../../domain/institution'

const TEAM = new Set<string>(TEAM_ROLES)
const TEAM_ADMIN = new Set<string>(TEAM_ADMIN_ROLES)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
/** Quem age sem gateway (dev local com `REQUIRE_ADMIN=false`). */
const LOCAL_ACTOR_ID = '00000000-0000-0000-0000-000000000000'

type Headers = Record<string, string | undefined>

/**
 * Defesa em profundidade das rotas da equipe. O RBAC real é do gateway (JWT + roles); aqui
 * conferimos os `X-Auth-User-*` injetados. FAIL-CLOSED: papel e situação precisam estar
 * PRESENTES (o gateway sempre injeta os dois; ausente = não passou pelo gateway).
 */
export function requireTeam(
  headers: Headers,
  requireAdminEnabled: boolean,
  opts: { admin?: boolean } = {},
): void {
  if (!requireAdminEnabled) return
  const role = headers['x-auth-user-role']
  const status = headers['x-auth-user-status']
  if (!role || !status) throw new UnauthorizedError('Autenticação necessária')
  if (status !== 'active') throw new ForbiddenError('Conta inativa')
  if (!(opts.admin ? TEAM_ADMIN : TEAM).has(role))
    throw new ForbiddenError('Permissão insuficiente')
}

/** `x-auth-user-name` chega URI-encoded quando tem acento (regra do gateway). */
export function decodeIdentityHeader(value: string | undefined): string | null {
  if (!value) return null
  try {
    return value.includes('%') ? decodeURIComponent(value) : value
  } catch {
    return value
  }
}

/** Quem da equipe agiu. Sem o id (só no dev local, sem a conferência) vale o id zerado. */
export function staffActor(headers: Headers, requireAdminEnabled: boolean): StaffActor {
  const id = headers['x-auth-user-id']
  const name = decodeIdentityHeader(headers['x-auth-user-name'])?.slice(0, 160) ?? null
  if (id && UUID.test(id)) return { id, name }
  if (!requireAdminEnabled && !id) return { id: LOCAL_ACTOR_ID, name }
  throw new UnauthorizedError('Autenticação necessária')
}

/**
 * Prova de origem do gateway (`x-internal-token`): sem ela, qualquer processo na rede interna
 * forjaria um admin. Sem `expected` (dev/local) não confere nada.
 */
export function assertInternalCaller(
  provided: string | undefined,
  expected: string | undefined,
): void {
  if (!expected) return
  if (!provided || !safeEqual(provided, expected)) {
    throw new UnauthorizedError('Chamada não autorizada (token interno ausente/inválido)')
  }
}
