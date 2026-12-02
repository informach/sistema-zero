import { LearnerLegacyAccessOriginRequestSchema } from '@sistemazero/core/learning-identity/legacy-access-origin'
import { Elysia } from 'elysia'
import type { ReadLearnerLegacyAccessOriginService } from '../../../application/internal/read-learner-legacy-access-origin.service'
import { requireInternalFactSource } from '../internal-auth'
export function learnerLegacyAccessOriginRoutes(deps: {
  service: ReadLearnerLegacyAccessOriginService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/learner-legacy-access-origin', ({ body }) => deps.service.execute(body), {
      body: LearnerLegacyAccessOriginRequestSchema.unwrap(),
    })
}
