import { StaffLearningPreviewRequestSchema } from '@sistemazero/core/staff'
import { Elysia } from 'elysia'
import type { ReadStaffLearningPreviewService } from '../../../application/internal/read-staff-learning-preview.service'
import { requireInternalFactSource } from '../internal-auth'

export function staffLearningPreviewRoutes(deps: {
  service: ReadStaffLearningPreviewService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
    })
    .post('/auth/internal/staff-learning-preview', ({ body }) => deps.service.execute(body), {
      body: StaffLearningPreviewRequestSchema.unwrap(),
    })
}
