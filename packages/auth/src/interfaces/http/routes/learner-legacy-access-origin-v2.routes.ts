import { LearnerLegacyAccessOriginV2RequestSchema } from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
import { Elysia } from 'elysia'
import type { ReadLearnerLegacyAccessOriginV2Service } from '../../../application/internal/read-learner-legacy-access-origin-v2.service'
import { requireInternalFactSource } from '../internal-auth'
export function learnerLegacyAccessOriginV2Routes(deps: {
  service: ReadLearnerLegacyAccessOriginV2Service
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post(
      '/auth/internal/learner-legacy-access-origin-v2',
      ({ body }) => deps.service.execute(body),
      { body: LearnerLegacyAccessOriginV2RequestSchema.unwrap() },
    )
}
