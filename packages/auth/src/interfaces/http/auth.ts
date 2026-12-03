import {
  KIDS_IDENTITY_HEADERS,
  parseRegularSessionAuthTimeHeader,
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
} from '@sistemazero/core/security'
import {
  type GuardianSessionCarrier,
  resolveGuardianSessionCarrier,
} from '../../domain/guardian-session/guardian-session-carrier'
import { isRecentParentAuth } from '../../domain/study-access/policy'
import { isPrivilegedUserRole, isUserRole, type UserRole } from '../../domain/user/user.role'
import { isUserStatus, type UserStatus } from '../../domain/user/user.status'

/** Subconjunto do contexto Elysia necessário para resolver o IP de origem. */
export interface AuthContext {
  request: Request
  server: { requestIP(request: Request): { address: string } | null } | null
  headers: Record<string, string | undefined>
}

/** Identidade de quem chama, resolvida dos headers `X-Auth-User-*` do gateway. */
export interface GatewayActor {
  id: string
  role: UserRole
  status: UserStatus
}

/**
 * Resolve o usuário que faz a chamada a partir dos headers `X-Auth-User-*` que o
 * GATEWAY injeta após verificar o JWT (confiáveis — o gateway remove os de entrada,
 * anti-spoof, e só os injeta quando resolve o usuário das claims). Retorna `null`
 * se faltarem campos essenciais ou se papel/status forem inválidos. As rotas admin
 * exigem, além disso, role ∈ {superadmin, admin} (re-checagem na borda).
 */
export function resolveGatewayActor(
  headers: Record<string, string | undefined>,
): GatewayActor | null {
  const id = headers['x-auth-user-id']?.trim()
  const role = headers['x-auth-user-role']?.trim()
  const status = headers['x-auth-user-status']?.trim()
  if (!id || !isUserRole(role) || !isUserStatus(status)) return null
  return { id, role, status }
}

/** Contexto Kids que o GATEWAY injeta a partir da claim `kids` verificada. */
export type GatewayKidsContext = { kind: 'parent'; authenticatedAt: number } | { kind: 'student' }

/**
 * Lê o contexto Kids dos headers de identidade do gateway (`x-auth-kids-*`, removidos da
 * entrada como os `x-auth-user-*`; só valem depois do `requireInternalToken`). Ausente =
 * sessão de outro produto (ou suporte), que NÃO ganha as exigências do Kids. ⚠️ Responsável
 * com hora de login ilegível vale como login ANTIGO (0): a exigência de login recente falha
 * fechada.
 */
export function resolveGatewayKidsContext(
  headers: Record<string, string | undefined>,
): GatewayKidsContext | null {
  const kind = headers[KIDS_IDENTITY_HEADERS.context]?.trim()
  if (kind === 'student') return { kind: 'student' }
  if (kind !== 'parent') return null
  const raw = headers[KIDS_IDENTITY_HEADERS.authTime]?.trim() ?? ''
  const authenticatedAt = /^\d{1,12}$/.test(raw) ? Number(raw) : 0
  return { kind: 'parent', authenticatedAt }
}

/**
 * A sessão do RESPONSÁVEL que o Gateway declarou nos headers de identidade: a adulta do Kids
 * (`x-auth-kids-*`) OU a regular própria (`x-auth-regular-session-id` + hora da autenticação
 * em `x-auth-session-auth-time`), nunca as duas, e nunca uma sessão de perfil, aluno, suporte
 * ou desktop. É o único leitor HTTP do portador: toda rota "da área dos responsáveis" passa
 * por aqui e o repositório relê a família no banco (o header sozinho não prova nada).
 * ⚠️ Só vale depois do `requireInternalToken`. Hora ausente ou ilegível vale como login
 * ANTIGO (`authenticatedAt: 0`): a exigência de login recente falha fechada.
 */
export function resolveGatewayGuardianSession(
  headers: Record<string, string | undefined>,
): GuardianSessionCarrier | null {
  const kids = resolveGatewayKidsContext(headers)
  const present = (name: string) => headers[name] !== undefined
  return resolveGuardianSessionCarrier({
    kidsPresent: Object.values(KIDS_IDENTITY_HEADERS).some(present),
    kidsParent:
      kids?.kind === 'parent'
        ? {
            sessionId: headers[KIDS_IDENTITY_HEADERS.sessionId] ?? '',
            authenticatedAt: kids.authenticatedAt,
          }
        : null,
    regularSessionId: headers[REGULAR_SESSION_HEADER],
    regularAuthenticatedAt: parseRegularSessionAuthTimeHeader(
      headers[REGULAR_SESSION_AUTH_TIME_HEADER],
    ),
    profile: present('x-auth-account-id'),
    impersonation: present('x-auth-impersonator-id'),
    desktop: present('x-auth-desktop-device-id'),
  })
}

/**
 * A sessão do responsável tem autenticação de até 15 minutos? Para as rotas que só recebem os
 * headers do Gateway (perfis). `undefined` = não há responsável declarado (sessão de perfil,
 * suporte, desktop ou chamada sem SID): essas seguem sem a exigência, como sempre. Headers que
 * DECLARAM o responsável (Kids `parent` ou SID regular) mas não formam um portador válido
 * (os dois juntos, misturados com perfil/suporte, SID ilegível) valem como login ANTIGO.
 */
export function resolveGatewayGuardianAuthRecent(
  headers: Record<string, string | undefined>,
  now = new Date(),
): boolean | undefined {
  const session = resolveGatewayGuardianSession(headers)
  if (session) return isRecentParentAuth(session.authenticatedAt, now)
  const declared =
    resolveGatewayKidsContext(headers)?.kind === 'parent' ||
    headers[REGULAR_SESSION_HEADER] !== undefined
  return declared ? false : undefined
}

/**
 * Equipe interna (superadmin/admin/staff) — espelha o `isPrivilegedActor` do
 * members. Usada p/ liberar testes/verificação da plataforma à equipe (ex.: perfis
 * Kids ILIMITADOS), enquanto o `customer` segue limitado pelo plano.
 */
export function isPrivilegedRole(role: UserRole): boolean {
  return isPrivilegedUserRole(role)
}

/**
 * Resolve o IP de origem. Atrás de proxy confiável, NUNCA confie na entrada mais
 * à esquerda do `X-Forwarded-For` (forjável pelo cliente): calcula a entrada
 * anterior ao bloco de `trustedProxyHops` últimos IPs (que correspondem aos proxies confiáveis).
 * Fail-closed.
 */
export function resolveClientIp(
  ctx: AuthContext,
  trustProxy: boolean,
  trustedProxyHops: number,
): string {
  const socketIp = ctx.server?.requestIP(ctx.request)?.address ?? ''
  if (!trustProxy) return socketIp

  const forwarded = ctx.headers['x-forwarded-for']
  if (!forwarded) return socketIp

  const chain = forwarded
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
  if (chain.length === 0) return socketIp

  const hops = Math.max(1, trustedProxyHops)
  const idx = chain.length - hops - 1
  // Fail-closed: cadeia mais curta que os hops confiáveis → usa o IP do socket
  // (não-forjável).
  if (idx < 0) return socketIp
  return chain[idx] ?? socketIp
}

/** Extrai o token de um header `Authorization: Bearer <token>`. */
export function extractBearer(header: string | undefined): string | undefined {
  if (!header || !/^Bearer\s+/i.test(header)) return undefined
  const token = header.replace(/^Bearer\s+/i, '').trim()
  return token.length > 0 ? token : undefined
}
