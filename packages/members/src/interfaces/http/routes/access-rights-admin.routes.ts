import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import {
  type AccessOperationsService,
  CoverageQuerySchema,
  ManualGrantInputSchema,
  ManualRevokeInputSchema,
} from '../../../application/access-rights/access-operations.service'
import { assertInternalCaller, requireAdmin, resolveUserId } from '../auth'

type Headers = Record<string, string | undefined>

/** Conceder ou revogar direito é da administração, fora de sessão de suporte. */
function requireRightsWriter(headers: Headers) {
  const role = headers['x-auth-user-role']
  if (!role || !(TEAM_ADMIN_ROLES as readonly string[]).includes(role))
    throw new ForbiddenError('Só a administração concede ou revoga acesso.')
  if (headers['x-auth-impersonator-id'] !== undefined)
    throw new ForbiddenError('Sessão de suporte não concede acesso.')
}

/**
 * Operação da equipe sobre os direitos positivos (P1-03): estado do perfil, cobertura de
 * licença, concessão manual com prazo e motivo, revogação, sombra e inventário dos antigos.
 */
export function accessRightsAdminRoutes(deps: {
  service: AccessOperationsService
  internalToken: string | undefined
  requireAdminEnabled: boolean
}) {
  return new Elysia({ prefix: '/members/admin/access-rights' })
    .onBeforeHandle(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      requireAdmin(headers, deps.requireAdminEnabled)
    })
    .onAfterHandle(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/profiles/:profileId', ({ params }) => deps.service.profileState(params.profileId), {
      params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
    })
    .post('/coverage', ({ body }) => deps.service.coverage(body), { body: CoverageQuerySchema })
    .get('/shadow', ({ query }) => deps.service.shadowSummary(query.days ?? 7), {
      query: t.Object({ days: t.Optional(t.Numeric({ minimum: 1, maximum: 30 })) }),
    })
    .get('/legacy-inventory', () => deps.service.legacyInventory())
    .post(
      '/manual-grants',
      ({ body, headers }) => {
        requireRightsWriter(headers)
        return deps.service.grantManual(resolveUserId(headers), body)
      },
      { body: ManualGrantInputSchema },
    )
    .post(
      '/manual-grants/:sourceId/revoke',
      ({ body, headers, params }) => {
        requireRightsWriter(headers)
        return deps.service.revokeManual(resolveUserId(headers), params.sourceId, body)
      },
      {
        params: t.Object({ sourceId: t.String({ format: 'uuid' }) }),
        body: ManualRevokeInputSchema,
      },
    )
}
