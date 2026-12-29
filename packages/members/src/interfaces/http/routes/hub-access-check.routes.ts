import { UnauthorizedError } from '@sistemazero/core/http'
import { HubAccessCheckRequestSchema } from '@sistemazero/core/hub-access'
import { Elysia } from 'elysia'
import type { HubAccessCheckService } from '../../../application/access-check/hub-access-check.service'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { assertInternalCaller } from '../auth'

/** Private purpose-scoped endpoint, with no Gateway mapping or claimed identity headers. */
export function hubAccessCheckRoutes(deps: {
  service: Pick<HubAccessCheckService, 'execute'>
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim()) throw new LearningIdentityUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Use o contexto interno da comunidade.')
    })
    .post(
      '/members/internal/hub-access-check',
      async ({ body }) => {
        try {
          return await deps.service.execute(body)
        } catch (error) {
          if (error instanceof AccessDeniedError) return { state: 'denied' as const, request: body }
          if (error instanceof LearningIdentityUnavailableError) throw error
          throw new LearningIdentityUnavailableError()
        }
      },
      { body: HubAccessCheckRequestSchema.unwrap() },
    )
}
