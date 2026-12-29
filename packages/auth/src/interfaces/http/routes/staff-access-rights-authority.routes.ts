import { StaffAccessRightsRequestSchema } from '@sistemazero/core/staff'
import { Elysia } from 'elysia'
import type { ReadStaffAccessRightsAuthorityService } from '../../../application/internal/read-staff-access-rights-authority.service'
import { requireInternalFactSource } from '../internal-auth'

export function staffAccessRightsAuthorityRoutes(deps: {
  service: ReadStaffAccessRightsAuthorityService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post(
      '/auth/internal/staff-access-rights-authority',
      ({ body }) => deps.service.execute(body),
      {
        body: StaffAccessRightsRequestSchema.unwrap(),
      },
    )
}
