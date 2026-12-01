import { AdultRemovalPurposeRequestSchema } from '@sistemazero/core/account-removal/purpose'
import { Elysia } from 'elysia'
import type { ReadAdultRemovalPurposeService } from '../../../application/internal/read-adult-removal-purpose.service'
import { requireInternalFactSource } from '../internal-auth'

export function adultRemovalPurposeRoutes(deps: {
  service: ReadAdultRemovalPurposeService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/adult-removal-purpose', ({ body }) => deps.service.execute(body), {
      body: AdultRemovalPurposeRequestSchema.unwrap(),
    })
}
