import { UnauthorizedError } from '@sistemazero/core/http'
import { StaffRecipientDirectoryRequestSchema } from '@sistemazero/core/staff'
import { Elysia } from 'elysia'
import type { ReadStaffRecipientDirectoryService } from '../../../application/internal/read-staff-recipient-directory.service'
import { requireInternalToken } from '../internal-auth'

export function staffRecipientDirectoryRoutes(deps: {
  service: ReadStaffRecipientDirectoryService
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
    .post('/auth/internal/staff-recipient-directory', ({ body }) => deps.service.execute(body), {
      body: StaffRecipientDirectoryRequestSchema.unwrap(),
    })
}
