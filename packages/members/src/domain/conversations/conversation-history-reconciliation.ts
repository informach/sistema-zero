import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { ConversationSourceState } from './conversation-source-control'

export const ReconcileConversationHistorySchema = z.strictObject({
  planId: IdentityUuidSchema,
  expectedPlanHash: z.string().regex(/^[a-f0-9]{64}$/),
  expectedFreezeVersion: z.number().int().min(1).max(2_147_483_647),
})
export type ReconcileConversationHistory = z.infer<typeof ReconcileConversationHistorySchema>
export type ConversationReconciliationIssue =
  | 'source_missing'
  | 'source_changed'
  | 'review_missing'
  | 'review_required'
  | 'review_changed'
  | 'import_missing'
  | 'backup_unavailable'
  | 'freeze_version_changed'
  | 'identity_unavailable'
  | 'target_missing'
  | 'target_changed'
  | 'transformation_mismatch'
  | 'counts_mismatch'

export interface ConversationHistoryReconciliationItem {
  conversationId: string
  /** Authorized removal is neither missing-data corruption nor a capability to reactivate. */
  erasure?: { operationId: string; purgedAt: string }
  issues: ConversationReconciliationIssue[]
  sourceHash: string | null
  expectedTargetHash: string | null
  recordedTargetHash: string | null
  currentTargetHash: string | null
  messageCount: number
  staffReadCount: number
}
/** Dated diagnostic snapshot. Never accepted as an activation capability. */
export interface ConversationHistoryReconciliation {
  planId: string
  planHash: string
  checkedAt: string
  source: ConversationSourceState
  range: {
    after: string | null
    through: string | null
    uncapturedIds: string[]
    uncapturedTruncated: boolean
    hasMore: boolean
  }
  items: ConversationHistoryReconciliationItem[]
  cohortMatches: boolean
  wholeSourceMatches: boolean
  activationAllowed: false
}
