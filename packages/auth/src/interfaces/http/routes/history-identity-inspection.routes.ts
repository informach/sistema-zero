import { UnauthorizedError } from '@sistemazero/core/http'
import { HistoryIdentityInspectionRequestSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import type { InspectHistoryIdentitiesService } from '../../../application/internal/inspect-history-identities.service'
import { requireInternalToken } from '../internal-auth'

export function historyIdentityInspectionRoutes(deps: {
  service: InspectHistoryIdentitiesService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (
        !deps.internalToken ||
        headers.authorization ||
        Object.keys(headers).some((name) => name.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
    })
    .post('/auth/internal/learning-history-identities', ({ body }) => deps.service.execute(body), {
      body: HistoryIdentityInspectionRequestSchema.unwrap(),
    })
}
