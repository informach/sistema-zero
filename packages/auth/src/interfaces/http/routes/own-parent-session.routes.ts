import { OwnParentSessionRequestSchema } from '@sistemazero/core/account-session'
import { Elysia } from 'elysia'
import type { ReadOwnParentSessionService } from '../../../application/internal/read-own-parent-session.service'
import { requireInternalFactSource } from '../internal-auth'

export function ownParentSessionRoutes(deps: {
  service: ReadOwnParentSessionService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/own-parent-session', ({ body }) => deps.service.execute(body), {
      body: OwnParentSessionRequestSchema.unwrap(),
    })
}
