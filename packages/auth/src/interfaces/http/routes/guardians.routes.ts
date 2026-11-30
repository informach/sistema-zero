import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { KIDS_IDENTITY_HEADERS } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import { resolveGatewayActor, resolveGatewayKidsContext } from '../auth'
import { requireInternalToken } from '../internal-auth'

const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
const familyView = t.Object({
  id,
  version: t.Integer({ minimum: 1, maximum: 2_147_483_647 }),
  state: t.Union([t.Literal('active'), t.Literal('recovery_pending'), t.Literal('closed')]),
  principalUserId: t.Union([id, t.Null()]),
  createdAt: t.String({ format: 'date-time' }),
  updatedAt: t.String({ format: 'date-time' }),
})

/** Conta, sessão e permissões são resolvidas pelo Auth; o body só seleciona a operação. */
export function guardiansRoutes(deps: {
  service: GuardianService
  internalToken: string | undefined
}) {
  const parentSession = async (headers: Record<string, string | undefined>) => {
    requireInternalToken(headers, deps.internalToken)
    const actor = resolveGatewayActor(headers)
    if (actor?.status !== 'active') throw new UnauthorizedError('Sessão inválida.')
    if (
      resolveGatewayKidsContext(headers)?.kind !== 'parent' ||
      headers['x-auth-account-id'] ||
      headers['x-auth-impersonator-id'] ||
      headers['x-auth-desktop-device-id']
    )
      throw new ForbiddenError('Use a sessão do responsável na área dos pais.')
    return deps.service.resolveParentSession(
      actor.id,
      headers[KIDS_IDENTITY_HEADERS.sessionId] ?? '',
    )
  }
  return new Elysia()
    .get(
      '/auth/families',
      async ({ headers, query, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await parentSession(headers)
        const page = await deps.service.listFamilies(actor, {
          limit: query.limit ?? 25,
          after: query.after ?? null,
        })
        return { families: [...page.families], nextCursor: page.nextCursor }
      },
      {
        query: t.Object({
          limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, multipleOf: 1 })),
          after: t.Optional(id),
        }),
        response: {
          200: t.Object({
            families: t.Array(familyView, { maxItems: 100 }),
            nextCursor: t.Union([id, t.Null()]),
          }),
        },
      },
    )
    .get(
      '/auth/parents/guarded-profiles',
      async ({ headers, query, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await parentSession(headers)
        return deps.service.listGuardedProfiles(actor, {
          limit: query.limit ?? 25,
          after: query.after ?? null,
        })
      },
      {
        query: t.Object({
          limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, multipleOf: 1 })),
          after: t.Optional(id),
        }),
      },
    )
    .post(
      '/auth/families',
      async ({ headers, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await parentSession(headers)
        const result = await deps.service.createFamily(actor, body.requestId)
        set.status = 201
        return result
      },
      { body: t.Object({ requestId: id }), response: { 201: t.Object({ family: familyView }) } },
    )
    .delete(
      '/auth/profiles/:id/guardians/:guardianUserId',
      async ({ headers, body, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor, recentAuthentication } = await parentSession(headers)
        return deps.service.revokeCompanion(
          actor,
          { profileId: params.id, guardianUserId: params.guardianUserId, ...body },
          recentAuthentication,
        )
      },
      {
        params: t.Object({ id, guardianUserId: id }),
        body: t.Object({
          expectedVersion: t.Integer({ minimum: 1, maximum: 2_147_483_647 }),
          requestId: id,
        }),
        response: {
          200: t.Object({
            authorizationVersion: t.Integer({ minimum: 1, maximum: 2_147_483_647 }),
          }),
        },
      },
    )
}
