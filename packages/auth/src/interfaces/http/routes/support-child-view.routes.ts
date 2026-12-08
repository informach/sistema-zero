import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { SupportChildViewService } from '../../../application/support-child-view/support-child-view.service'
import {
  type AuthContext,
  resolveClientIp,
  resolveGatewayActor,
  resolveGatewayKidsContext,
} from '../auth'
import { requireInternalToken } from '../internal-auth'

const UUID = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'

/**
 * Suporte na área da criança (08/12/2026). Só a sessão de SUPORTE da conta de um responsável
 * (`x-auth-impersonator-id`, sem contexto Kids, sem perfil): lista as crianças convertidas dela e
 * entra, só para olhar, na que tem a autorização `support_access` vigente.
 */
export function supportChildViewRoutes(deps: {
  service: SupportChildViewService
  internalToken: string | undefined
  trustProxy: boolean
  trustedProxyHops: number
}) {
  const clientIp = (ctx: AuthContext): string =>
    resolveClientIp(ctx, deps.trustProxy, deps.trustedProxyHops)
  const supportSession = (headers: Record<string, string | undefined>) => {
    requireInternalToken(headers, deps.internalToken)
    const actor = resolveGatewayActor(headers)
    if (!actor) throw new UnauthorizedError('Identidade do gateway ausente')
    if (actor.status !== 'active') throw new ForbiddenError('Conta sem acesso (status)')
    const impersonatorUserId = headers['x-auth-impersonator-id']?.trim()
    if (
      !impersonatorUserId ||
      resolveGatewayKidsContext(headers) ||
      headers['x-auth-account-id']?.trim()
    )
      throw new ForbiddenError('Abra pela sessão de suporte da conta do responsável.')
    return { accountUserId: actor.id, impersonatorUserId }
  }
  return new Elysia({ prefix: '/auth/support' })
    .get('/children', ({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.children(supportSession(headers))
    })
    .post(
      '/children/:id/view',
      ({ headers, params, body, request, server, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.enter({
          ...supportSession(headers),
          profileId: params.id,
          refreshToken: body.refreshToken,
          userAgent: headers['user-agent'] ?? null,
          ip: clientIp({ request, server, headers } as AuthContext),
        })
      },
      {
        params: t.Object({ id: t.String({ pattern: UUID }) }),
        body: t.Object({ refreshToken: t.String({ minLength: 1, maxLength: 512 }) }),
      },
    )
}
