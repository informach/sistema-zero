import {
  type HistoryIdentityRecord,
  HistoryIdentityRecordsSchema,
} from '@sistemazero/core/learning-identity'
import { stableJson } from '../../../domain/shared/stable-json'
import {
  conversationHistoryClassificationView,
  selectConversationHistoryIdentity,
} from './conversation-history-classification.repository'
import type { conversationHistoryClassifications } from './schema'

/** Pure correlation of a reviewed namespace with current Auth facts. Never creates identity or supplies authority. */
export function resolveReviewedConversationIdentity(
  reviewed: typeof conversationHistoryClassifications.$inferSelect,
  record: HistoryIdentityRecord,
) {
  const view = conversationHistoryClassificationView(reviewed)
  if (view.decision.state !== 'classified' || reviewed.sourceUserId !== record.id) return null
  const original = HistoryIdentityRecordsSchema.parse(reviewed.identityRecords)[0],
    current = selectConversationHistoryIdentity(view.decision.identity.kind, record)
  if (
    !original ||
    current.createdAt !==
      selectConversationHistoryIdentity(view.decision.identity.kind, original).createdAt ||
    stableJson(current.identity) !== stableJson(view.decision.identity) ||
    (view.decision.identity.kind === 'learner_profile' &&
      stableJson(original.creation) !== stableJson(record.creation))
  )
    return null
  return current
}
