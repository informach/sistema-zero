import type { GallerySubmissionItem, PintaLessonDelivery } from '@sistemazero/core/learning'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type { StaffConversationTarget } from '../conversations/learning-conversation'
import type { StudioSubmissionDetail } from './studio-submission-repository.port'

export type StaffLearningSubmission = StudioSubmissionDetail & { revision: string }
export interface StaffLearningReviewRepository {
  current(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ): Promise<StaffLearningSubmission>
  previous(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ): Promise<{ project: unknown; submittedAt: Date; revision: string }>
  restore(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    expectedRevision: string,
  ): Promise<StaffLearningSubmission>
  markReviewed(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    command: { expectedRevision: string; reviewed: boolean },
  ): Promise<StaffLearningSubmission>
  pinta(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    version: 'current' | 'previous',
  ): Promise<{
    owner: { userId: string; blockId: string }
    snapshot: PintaLessonDelivery
    checkedAt: string
    validUntil: string
  }>
  gallery(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    command: { version: 'current' | 'previous'; requestId: string; itemId: string },
  ): Promise<{
    item: Pick<GallerySubmissionItem, 'storageKey' | 'parts'>
    checkedAt: string
    validUntil: string
  }>
}
