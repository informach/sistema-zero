import { eq, inArray, sql } from 'drizzle-orm'
import { HistoryClassificationConflictError } from '../../../domain/conversations/conversation-history-classification'
import type {
  ConversationHistoryReconciliation,
  ConversationHistoryReconciliationItem,
  ReconcileConversationHistory,
} from '../../../domain/conversations/conversation-history-reconciliation'
import {
  CONVERSATION_SOURCE,
  ConversationSourceUnavailableError,
} from '../../../domain/conversations/conversation-source-control'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import { readConversationAdultErasure } from './conversation-adult-erasure-record'
import { conversationHistoryClassificationView } from './conversation-history-classification.repository'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import { readExpectedConversationTargetHash } from './conversation-history-expected-target'
import {
  readConversationHistoryImport,
  readPlanImports,
} from './conversation-history-import-record'
import { readConversationHistoryPlan } from './conversation-history-plan.repository'
import { legacyConversationHashSql } from './conversation-history-source'
import { conversationHistoryTargetHashSql } from './conversation-history-target'
import {
  conversationHistoryBackups as backups,
  canonicalLearnerProfiles,
  conversationHistoryItems as capturedItems,
  conversationSourceControls as controls,
  conversationHistoryClassifications as decisions,
  conversationHistoryClassificationHeads as heads,
  learningConversations,
  learningConversationMessages as messages,
  learningConversationStaffReads as staffReads,
  teacherThreads,
} from './schema'

/** Shared verifier: the reader uses its snapshot; activation holds the source barrier and locks receipts. */
export async function reconcileConversationHistoryInTransaction(
  tx: ConversationHistoryTransaction,
  query: ReconcileConversationHistory,
  at: Date,
  clock: () => Date,
  access: 'locked' | 'snapshot',
): Promise<ConversationHistoryReconciliation> {
  const plan = await readConversationHistoryPlan(tx, query.planId)
  if (plan.sourceHash !== query.expectedPlanHash) throw new HistoryClassificationConflictError()
  // No FOR SHARE: the report describes this RR snapshot, not a capability reusable at cutover.
  const [source] = await tx.select().from(controls).where(eq(controls.source, CONVERSATION_SOURCE))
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
  // Uma captura tem no máximo 200 itens. Buscar os fatos do conjunto na mesma
  // transação evita percursos de rede por conversa sem estender a autorização.
  const ids = plan.candidates.map((c) => c.id)
  const receiptFor = await readPlanImports(tx, plan, clock, access)
  const reviews = await tx
    .select({ head: heads, reviewed: decisions })
    .from(heads)
    .leftJoin(decisions, eq(decisions.id, heads.classificationId))
    .where(inArray(heads.conversationId, ids))
  const reviewById = new Map(reviews.map((r) => [r.head.conversationId, r]))
  const profiles = await tx
    .select()
    .from(canonicalLearnerProfiles)
    .where(
      inArray(
        canonicalLearnerProfiles.profileId,
        plan.candidates.map((c) => c.subjectId),
      ),
    )
  const profileById = new Map(profiles.map((p) => [p.profileId, p]))
  const sources = await tx.execute<{ id: string; hash: string }>(
    sql`select legacy.id, ${legacyConversationHashSql()} as hash from ${teacherThreads} legacy
      inner join ${capturedItems} src on src.conversation_id=legacy.id where src.plan_id=${plan.id}::uuid`,
  )
  const sourceById = new Map(Array.from(sources, (row) => [row.id, row] as const))
  const targets = await tx.execute<{
    id: string
    hash: string
    messages: number
    reads: number
  }>(sql`
    select canonical.id, ${conversationHistoryTargetHashSql()} as hash,
      (select count(*)::int from ${messages} where conversation_id=canonical.id) as messages,
      (select count(*)::int from ${staffReads} where conversation_id=canonical.id) as reads
    from ${learningConversations} canonical inner join ${capturedItems} dst
    on dst.conversation_id=canonical.id where dst.plan_id=${plan.id}::uuid`)
  const targetById = new Map(Array.from(targets, (row) => [row.id, row] as const))
  for (const candidate of plan.candidates) {
    const erased = await readConversationAdultErasure(tx, candidate.id)
    if (erased) {
      const legacy = erased.legacy
      const [remaining] = await tx.execute<{ source: boolean; target: boolean }>(
        sql`select exists(select 1 from ${teacherThreads} where id=${candidate.id}::uuid) as source, exists(select 1 from members.learning_conversations where id=${candidate.id}::uuid) as target`,
      )
      if (
        !legacy ||
        erased.targetAccountId !== candidate.subjectId ||
        legacy.sourceHash !== candidate.sourceHash ||
        legacy.messageCount !== candidate.messageCount ||
        legacy.staffReadCount !== candidate.staffReadCount ||
        source.mode !== 'canonical' ||
        remaining?.source ||
        remaining?.target
      )
        throw new HistoryClassificationConflictError()
      const receipt = await readConversationHistoryImport(tx, legacy.importId, clock, access)
      if (!receipt?.erased) throw new HistoryClassificationConflictError()
      items.push({
        conversationId: candidate.id,
        erasure: { operationId: erased.operationId, purgedAt: erased.purgedAt },
        issues: [],
        sourceHash: null,
        expectedTargetHash: null,
        recordedTargetHash: legacy.targetHash,
        currentTargetHash: null,
        messageCount: candidate.messageCount,
        staffReadCount: candidate.staffReadCount,
      })
      continue
    }
    const legacy = sourceById.get(candidate.id),
      { head, reviewed } = reviewById.get(candidate.id) ?? {},
      receipt = await receiptFor(candidate.id),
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
      if (!backup || backup.purgedAt || backup.expiresAt.getTime() <= clock().getTime())
        item.issues.push('backup_unavailable')
      if (row.subjectKind === 'learner_profile') {
        const profile = profileById.get(row.sourceUserId)
        if (
          !profile ||
          profile.deletedAt ||
          profile.creatorAccountSnapshotId !== row.creatorAccountSnapshotId
        )
          item.issues.push('identity_unavailable')
      } else {
        if (await isAdultNamespaceClosed(tx, row.sourceUserId))
          item.issues.push('identity_unavailable')
      }
      item.expectedTargetHash = await readExpectedConversationTargetHash(tx, candidate.id, row)
      const target = targetById.get(candidate.id)
      item.currentTargetHash = target?.hash ?? null
      if (!item.currentTargetHash) item.issues.push('target_missing')
      else if (item.currentTargetHash !== row.targetHash) item.issues.push('target_changed')
      if (
        item.expectedTargetHash &&
        (item.expectedTargetHash !== row.targetHash ||
          item.expectedTargetHash !== item.currentTargetHash)
      )
        item.issues.push('transformation_mismatch')
      const counts = target ?? { messages: 0, reads: 0 }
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
}
