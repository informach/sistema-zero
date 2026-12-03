import { LearnerCertificateIdentityRequestSchema } from '@sistemazero/core/learning-identity/certificate'
import { Elysia } from 'elysia'
import type { ReadLearnerCertificateIdentityService } from '../../../application/internal/read-learner-certificate-identity.service'
import { requireInternalFactSource } from '../internal-auth'
export function learnerCertificateIdentityRoutes(deps: {
  service: ReadLearnerCertificateIdentityService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/learner-certificate-identity', ({ body }) => deps.service.execute(body), {
      body: LearnerCertificateIdentityRequestSchema.unwrap(),
    })
}
