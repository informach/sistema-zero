import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import {
  type AccessOperationsService,
  CoverageQuerySchema,
  LegacyMigrationInputSchema,
  ManualGrantInputSchema,
  ManualRevokeInputSchema,
} from '../../../application/access-rights/access-operations.service'
import { StaffAccessRightsUnavailableError } from '../../../domain/access-rights/admin-authorization'
import { assertInternalCaller, requireAdmin } from '../auth'

type Headers = Record<string, string | undefined>

function ownRegularActor(headers: Headers) {
  if (
    [
      'x-auth-impersonator-id',
      'x-auth-kids-context',
      'x-auth-kids-session-id',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ].some((key) => headers[key] !== undefined)
  )
    throw new ForbiddenError('Use uma sessão própria regular da equipe.')
  const user = IdentityUuidSchema.safeParse(headers['x-auth-user-id']),
    sid = IdentityUuidSchema.safeParse(headers[REGULAR_SESSION_HEADER])
  if (!user.success || !sid.success)
    throw new UnauthorizedError('Entre novamente com a sua conta da equipe.')
  return { userId: user.data, sessionId: sid.data }
}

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
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => {
      if (!deps.internalToken?.trim()) throw new StaffAccessRightsUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      requireAdmin(headers, deps.requireAdminEnabled)
    })
    .get(
      '/families/:familyId',
      ({ params, headers }) => deps.service.familyState(ownRegularActor(headers), params.familyId),
      {
        params: t.Object({ familyId: t.String({ format: 'uuid' }) }),
      },
    )
    .get(
      '/profiles/:profileId',
      ({ params, headers }) =>
        deps.service.profileState(ownRegularActor(headers), params.profileId),
      {
        params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
      },
    )
    .post(
      '/coverage',
      ({ body, headers }) => deps.service.coverage(ownRegularActor(headers), body),
      { body: CoverageQuerySchema },
    )
    .get(
      '/shadow',
      ({ query, headers }) => deps.service.shadowSummary(ownRegularActor(headers), query.days ?? 7),
      {
        query: t.Object({ days: t.Optional(t.Numeric({ minimum: 1, maximum: 30 })) }),
      },
    )
    .get('/legacy-inventory', ({ headers }) =>
      deps.service.legacyInventory(ownRegularActor(headers)),
    )
    .post(
      '/legacy-migrations',
      ({ body, headers }) => {
        requireRightsWriter(headers)
        return deps.service.migrateLegacy(ownRegularActor(headers), body)
      },
      { body: LegacyMigrationInputSchema },
    )
    .post(
      '/manual-grants',
      ({ body, headers }) => {
        requireRightsWriter(headers)
        return deps.service.grantManual(ownRegularActor(headers), body)
      },
      { body: ManualGrantInputSchema },
    )
    .post(
      '/manual-grants/:sourceId/revoke',
      ({ body, headers, params }) => {
        requireRightsWriter(headers)
        return deps.service.revokeManual(ownRegularActor(headers), params.sourceId, body)
      },
      {
        params: t.Object({ sourceId: t.String({ format: 'uuid' }) }),
        body: ManualRevokeInputSchema,
      },
    )
}
