import { StaffRecipientDirectoryRequestSchema } from '@sistemazero/core/staff'
import { Elysia } from 'elysia'
import type { ReadStaffRecipientDirectoryService } from '../../../application/internal/read-staff-recipient-directory.service'
import { requireInternalFactSource } from '../internal-auth'

export function staffRecipientDirectoryRoutes(deps: {
  service: ReadStaffRecipientDirectoryService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/staff-recipient-directory', ({ body }) => deps.service.execute(body), {
      body: StaffRecipientDirectoryRequestSchema.unwrap(),
    })
}
