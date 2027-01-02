import { PROFILE_GUARDIAN_PERMISSIONS } from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { ReadGuardianAuthorizationService } from '../../../application/internal/read-guardian-authorization.service'
import { requireInternalToken } from '../internal-auth'

/** Apenas S2S: a borda pública nunca aceita um ator parental no corpo. */
export function guardianAuthorizationRoutes(deps: {
  service: ReadGuardianAuthorizationService
  internalToken: string | undefined
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  return new Elysia().post(
    '/auth/internal/guardian-authorization',
    async ({ body, headers, set }) => {
      if (!deps.internalToken || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.execute(body)
    },
    {
      body: t.Object(
        {
          actor: t.Object({ userId: id, sessionId: id }, { additionalProperties: false }),
          profileId: id,
          activityFamily: t.Optional(t.Literal(true)),
          permission: t.Union(PROFILE_GUARDIAN_PERMISSIONS.map((value) => t.Literal(value))),
        },
        { additionalProperties: false },
      ),
    },
  )
}
