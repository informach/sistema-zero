import { OwnRegularSessionRequestSchema } from '@sistemazero/core/account-session'
import { Elysia } from 'elysia'
import type { ReadOwnRegularSessionService } from '../../../application/internal/read-own-regular-session.service'
import { requireInternalFactSource } from '../internal-auth'

export function ownRegularSessionRoutes(deps: {
  service: ReadOwnRegularSessionService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/own-regular-session', ({ body }) => deps.service.execute(body), {
      body: OwnRegularSessionRequestSchema.unwrap(),
    })
}
