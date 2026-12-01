import { StaffConversationRequestSchema } from '@sistemazero/core/staff'
import { Elysia } from 'elysia'
import type { ReadStaffConversationAuthorityService } from '../../../application/internal/read-staff-conversation-authority.service'
import { requireInternalFactSource } from '../internal-auth'

export function staffConversationAuthorityRoutes(deps: {
  service: ReadStaffConversationAuthorityService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/staff-conversation-authority', ({ body }) => deps.service.execute(body), {
      body: StaffConversationRequestSchema.unwrap(),
    })
}
