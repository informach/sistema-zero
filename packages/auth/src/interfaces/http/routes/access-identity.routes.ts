import { ACCESS_ACTIONS } from '@sistemazero/core/access-rights'
import { UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { ReadAccessIdentityService } from '../../../application/internal/read-access-identity.service'
import { requireInternalToken } from '../internal-auth'

export function accessIdentityRoutes(deps: {
  service: ReadAccessIdentityService
  internalToken: string | undefined
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  return new Elysia()
    .post(
      '/auth/internal/profile-commercial-origin',
      async ({ body, headers, set }) => {
        if (!deps.internalToken || Object.keys(headers).some((key) => key.startsWith('x-auth-')))
          throw new UnauthorizedError('Origem interna inválida.')
        requireInternalToken(headers, deps.internalToken)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.commercialProfile(body)
      },
      {
        body: t.Object(
          { purpose: t.Literal('profile_commercial_origin'), profileId: id },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/auth/internal/access-identity',
      async ({ body, headers, set }) => {
        if (!deps.internalToken || headers['x-auth-user-id'] || headers['x-auth-impersonator-id'])
          throw new UnauthorizedError('Origem interna inválida.')
        requireInternalToken(headers, deps.internalToken)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.execute(body)
      },
      {
        body: t.Object(
          {
            profileId: id,
            action: t.Union(ACCESS_ACTIONS.map((value) => t.Literal(value))),
            actor: t.Object(
              {
                actorId: id,
                sessionId: id,
                familyId: t.Union([id, t.Null()]),
                kind: t.Union([t.Literal('adult'), t.Literal('learner'), t.Literal('service')]),
                effectiveProfileId: t.Union([id, t.Null()]),
                supportCaseId: t.Union([id, t.Null()]),
                authorizationVersion: t.Integer({ minimum: 1, maximum: 2_147_483_647 }),
              },
              { additionalProperties: false },
            ),
          },
          { additionalProperties: false },
        ),
      },
    )
}
