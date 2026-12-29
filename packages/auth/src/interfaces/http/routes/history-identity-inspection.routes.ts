import { HistoryIdentityInspectionRequestSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import type { InspectHistoryIdentitiesService } from '../../../application/internal/inspect-history-identities.service'
import { requireInternalFactSource } from '../internal-auth'

export function historyIdentityInspectionRoutes(deps: {
  service: InspectHistoryIdentitiesService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/learning-history-identities', ({ body }) => deps.service.execute(body), {
      body: HistoryIdentityInspectionRequestSchema.unwrap(),
    })
}
