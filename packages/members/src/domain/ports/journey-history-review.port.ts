import type {
  SubjectDomainMetadataSnapshotSchema,
  SubjectDomainReviewReceipt,
} from '@sistemazero/core/subject-domain-origin'
import type { z } from 'zod'
import type {
  JourneyHistoryReviewContext,
  JourneyReviewApplySchema,
  JourneyReviewSelectionSchema,
} from '../gamification/journey-history-review'

export interface JourneyHistoryReviewRepository {
  preview(
    context: JourneyHistoryReviewContext,
    selection: z.infer<typeof JourneyReviewSelectionSchema>,
  ): Promise<{
    snapshots: z.infer<typeof SubjectDomainMetadataSnapshotSchema>[]
    expectedSnapshots: z.infer<typeof JourneyReviewApplySchema>['expectedSnapshots']
  }>
  apply(
    context: JourneyHistoryReviewContext,
    command: z.infer<typeof JourneyReviewApplySchema>,
  ): Promise<{ state: 'applied' | 'replayed'; receipts: SubjectDomainReviewReceipt[] }>
}
