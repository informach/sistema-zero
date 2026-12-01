import { UnauthorizedError } from '@sistemazero/core/http'
import { StaffConversationRequestSchema } from '@sistemazero/core/staff'
import { Elysia } from 'elysia'
import type { ReadStaffConversationAuthorityService } from '../../../application/internal/read-staff-conversation-authority.service'
import { requireInternalToken } from '../internal-auth'

export function staffConversationAuthorityRoutes(deps: {
  service: ReadStaffConversationAuthorityService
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
    .post('/auth/internal/staff-conversation-authority', ({ body }) => deps.service.execute(body), {
      body: StaffConversationRequestSchema.unwrap(),
    })
}
