import { ProfileAffiliationsRequestSchema } from '@sistemazero/core/support-routing'
import { Elysia } from 'elysia'
import type { ReadProfileAffiliationsService } from '../../../application/internal/read-profile-affiliations.service'
import { requireInternalFactSource } from '../internal-auth'

export function profileAffiliationsRoutes(deps: {
  service: ReadProfileAffiliationsService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/profile-help-affiliations', ({ body }) => deps.service.execute(body), {
      body: ProfileAffiliationsRequestSchema.unwrap(),
    })
}
