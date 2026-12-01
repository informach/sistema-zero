import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { eq, sql } from 'drizzle-orm'
import { HistoryClassificationConflictError } from '../../../domain/conversations/conversation-history-classification'
import {
  type ConversationHistoryReconciliation,
  type ConversationHistoryReconciliationItem,
  type ReconcileConversationHistory,
  ReconcileConversationHistorySchema,
} from '../../../domain/conversations/conversation-history-reconciliation'
import {
  CONVERSATION_SOURCE,
  ConversationSourceUnavailableError,
} from '../../../domain/conversations/conversation-source-control'
import type { ConversationHistoryReconciliationReader } from '../../../domain/ports/conversation-history-reconciliation-reader.port'
import { conversationHistoryClassificationView } from './conversation-history-classification.repository'
import { withConversationHistoryAuthority } from './conversation-history-context'
import { readExpectedConversationTargetHash } from './conversation-history-expected-target'
import { readConversationHistoryImport } from './conversation-history-import-record'
import { readConversationHistoryPlan } from './conversation-history-plan.repository'
import { legacyConversationHashSql } from './conversation-history-source'
import { readConversationHistoryTargetHash } from './conversation-history-target'
import type { Database } from './db'
import {
  accountDeletionFences,
  conversationHistoryBackups as backups,
  canonicalLearnerProfiles,
  conversationHistoryItems as capturedItems,
  conversationSourceControls as controls,
  conversationHistoryClassifications as decisions,
  conversationHistoryClassificationHeads as heads,
  conversationHistoryImports as imports,
  learningConversationMessages as messages,
  learningConversationStaffReads as staffReads,
  teacherThreads,
} from './schema'

/** One bounded read-only snapshot. A successful report never activates consumers. */
export class DrizzleConversationHistoryReconciliationReader
  implements ConversationHistoryReconciliationReader
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  read(
    input: ResolvedStaffConversationAuthorization,
    queryInput: ReconcileConversationHistory,
  ): Promise<ConversationHistoryReconciliation> {
    const query = ReconcileConversationHistorySchema.parse(queryInput)
    return withConversationHistoryAuthority(
      this.db,
      input,
      this.clock,
      false,
      async (tx, _authority, at) => {
        const plan = await readConversationHistoryPlan(tx, query.planId)
        if (plan.sourceHash !== query.expectedPlanHash)
          throw new HistoryClassificationConflictError()
        // No FOR SHARE: the report describes this RR snapshot, not a capability reusable at cutover.
        const [source] = await tx
          .select()
          .from(controls)
          .where(eq(controls.source, CONVERSATION_SOURCE))
        if (!source) throw new ConversationSourceUnavailableError()
        const lower = plan.after ? sql`and legacy.id>${plan.after}::uuid` : sql``,
          upper = plan.upperBound ? sql`and legacy.id<=${plan.upperBound}::uuid` : sql``,
          extraRows = await tx.execute<{ id: string }>(sql`
          select legacy.id from ${teacherThreads} legacy where true ${lower} ${upper}
          and not exists(select 1 from ${capturedItems} i where i.plan_id=${plan.id}::uuid and i.conversation_id=legacy.id)
          order by legacy.id limit 202`),
          [tail] = await tx.execute<{
            present: boolean
          }>(sql`select exists(select 1 from ${teacherThreads} legacy
          where true ${plan.upperBound ? sql`and legacy.id>${plan.upperBound}::uuid` : lower}) as present`),
          items: ConversationHistoryReconciliationItem[] = []
        for (const candidate of plan.candidates) {
          const [legacy] = await tx.execute<{ hash: string }>(
              sql`select ${legacyConversationHashSql()} as hash from ${teacherThreads} legacy where legacy.id=${candidate.id}::uuid`,
            ),
            [head] = await tx.select().from(heads).where(eq(heads.conversationId, candidate.id)),
            [reviewed] = head
              ? await tx.select().from(decisions).where(eq(decisions.id, head.classificationId))
              : [],
            [receiptId] = await tx
              .select({ id: imports.id })
              .from(imports)
              .where(eq(imports.conversationId, candidate.id)),
            receipt = receiptId
              ? await readConversationHistoryImport(tx, receiptId.id, this.clock, 'snapshot')
              : null,
            item: ConversationHistoryReconciliationItem = {
              conversationId: candidate.id,
              issues: [],
              sourceHash: legacy?.hash ?? null,
              expectedTargetHash: null,
              recordedTargetHash: receipt?.row.targetHash ?? null,
              currentTargetHash: null,
              messageCount: candidate.messageCount,
              staffReadCount: candidate.staffReadCount,
            }
          if (!legacy) item.issues.push('source_missing')
          else if (legacy.hash !== candidate.sourceHash) item.issues.push('source_changed')
          const review = reviewed ? conversationHistoryClassificationView(reviewed) : null
          if (!review || !head) item.issues.push('review_missing')
          else if (review.decision.state !== 'classified') item.issues.push('review_required')
          else if (
            review.planId !== head.planId ||
            review.conversationId !== candidate.id ||
            review.sourceHash !== candidate.sourceHash ||
            review.sourceUserId !== candidate.subjectId
          )
            item.issues.push('review_changed')
          if (!receipt) item.issues.push('import_missing')
          else {
            const row = receipt.row
            if (
              row.sourceHash !== candidate.sourceHash ||
              row.sourceUserId !== candidate.subjectId ||
              row.audience !== candidate.audience ||
              row.classificationId !== head?.classificationId ||
              row.classificationPlanId !== head?.planId
            )
              item.issues.push('review_changed')
            if (row.freezeVersion !== query.expectedFreezeVersion)
              item.issues.push('freeze_version_changed')
            const [backup] = await tx
              .select({ expiresAt: backups.expiresAt, purgedAt: backups.purgedAt })
              .from(backups)
              .where(eq(backups.id, row.backupId))
            if (!backup || backup.purgedAt || backup.expiresAt.getTime() <= this.clock().getTime())
              item.issues.push('backup_unavailable')
            if (row.subjectKind === 'learner_profile') {
              const [profile] = await tx
                .select()
                .from(canonicalLearnerProfiles)
                .where(eq(canonicalLearnerProfiles.profileId, row.sourceUserId))
              if (
                !profile ||
                profile.deletedAt ||
                profile.creatorAccountSnapshotId !== row.creatorAccountSnapshotId
              )
                item.issues.push('identity_unavailable')
            } else {
              const [fence] = await tx
                .select()
                .from(accountDeletionFences)
                .where(eq(accountDeletionFences.accountId, row.sourceUserId))
              if (fence) item.issues.push('identity_unavailable')
            }
            item.expectedTargetHash = await readExpectedConversationTargetHash(
              tx,
              candidate.id,
              row,
            )
            item.currentTargetHash = await readConversationHistoryTargetHash(tx, candidate.id)
            if (!item.currentTargetHash) item.issues.push('target_missing')
            else if (item.currentTargetHash !== row.targetHash) item.issues.push('target_changed')
            if (
              item.expectedTargetHash &&
              (item.expectedTargetHash !== row.targetHash ||
                item.expectedTargetHash !== item.currentTargetHash)
            )
              item.issues.push('transformation_mismatch')
            const [counts] = await tx.execute<{ messages: number; reads: number }>(sql`select
            (select count(*)::int from ${messages} where conversation_id=${candidate.id}::uuid) as messages,
            (select count(*)::int from ${staffReads} where conversation_id=${candidate.id}::uuid) as reads`)
            if (
              counts?.messages !== candidate.messageCount ||
              counts.reads !== candidate.staffReadCount ||
              row.messageCount !== candidate.messageCount ||
              row.staffReadCount !== candidate.staffReadCount
            )
              item.issues.push('counts_mismatch')
          }
          item.issues = [...new Set(item.issues)]
          items.push(item)
        }
        const cohortMatches =
          source.mode === 'frozen' &&
          source.version === query.expectedFreezeVersion &&
          source.operationId !== null &&
          extraRows.length === 0 &&
          items.every((item) => item.issues.length === 0)
        return {
          planId: plan.id,
          planHash: plan.sourceHash,
          checkedAt: at.toISOString(),
          source: { mode: source.mode, version: source.version, operationId: source.operationId },
          range: {
            after: plan.after,
            through: plan.upperBound,
            uncapturedIds: Array.from(extraRows)
              .slice(0, 201)
              .map((row) => row.id),
            uncapturedTruncated: extraRows.length > 201,
            hasMore: tail?.present ?? false,
          },
          items,
          cohortMatches,
          wholeSourceMatches: cohortMatches && plan.after === null && !tail?.present,
          activationAllowed: false,
        }
      },
    )
  }
}
