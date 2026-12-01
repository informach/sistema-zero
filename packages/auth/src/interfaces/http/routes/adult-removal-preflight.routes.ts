import { AdultRemovalPreflightRequestSchema } from '@sistemazero/core/account-removal'
import { Elysia } from 'elysia'
import type { ReadAdultRemovalPreflightService } from '../../../application/internal/read-adult-removal-preflight.service'
import { requireInternalFactSource } from '../internal-auth'

export function adultRemovalPreflightRoutes(deps: {
  service: ReadAdultRemovalPreflightService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/adult-removal-preflight', ({ body }) => deps.service.execute(body), {
      body: AdultRemovalPreflightRequestSchema.unwrap(),
    })
}
