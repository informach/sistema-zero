import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { CertificateRecord } from '../certificate/certificate'
import type { AdminLearningInspectionFrame } from '../learning/admin-learning-inspection'
import type { MemberCourseRating } from './course-rating-repository.port'

export const AdminLearningHistoryCursorSchema = z
  .strictObject({
    at: z.iso.datetime({ precision: 6 }),
    id: IdentityUuidSchema,
  })
  .readonly()
export const AdminLearningHistoryFilterSchema = z
  .strictObject({
    audience: z.enum(['adult', 'kids']).optional(),
    learner: z.enum(['child', 'parents']).optional(),
    after: AdminLearningHistoryCursorSchema.optional(),
  })
  .readonly()
export type AdminLearningHistoryFilter = z.infer<typeof AdminLearningHistoryFilterSchema>
export type AdminLearningHistoryPage<T> = {
  items: T[]
  nextCursor: z.infer<typeof AdminLearningHistoryCursorSchema> | null
  legacyState: 'known' | 'classification_pending'
}
export interface AdminLearningHistoryReader {
  ratings(
    frame: AdminLearningInspectionFrame,
    filter: AdminLearningHistoryFilter,
  ): Promise<AdminLearningHistoryPage<MemberCourseRating>>
  certificates(
    frame: AdminLearningInspectionFrame,
    filter: AdminLearningHistoryFilter,
  ): Promise<AdminLearningHistoryPage<CertificateRecord>>
}
