import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  type HistoryIdentityRecord,
  HistoryIdentityRecordsSchema,
  type LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import {
  type ClassifyConversationHistory,
  ClassifyConversationHistorySchema,
  type ConversationHistoryClassificationView,
  HistoryClassificationConflictError,
  HistoryClassificationReviewRequiredError,
} from '../../../domain/conversations/conversation-history-classification'
import { ConversationSourceConflictError } from '../../../domain/conversations/conversation-source-control'
import { captureHistoryIdentitySource } from '../../../domain/conversations/history-identity-source'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { ConversationHistoryClassificationRepository } from '../../../domain/ports/conversation-history-classification-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import { verifiedConversationRedaction } from './conversation-adult-erasure-record'
import { withConversationHistoryAuthority } from './conversation-history-context'
import { readConversationHistoryPlan } from './conversation-history-plan.repository'
import { legacyConversationHashSql } from './conversation-history-source'
import {
  lockConversationSource,
  readConversationSourceControl,
} from './conversation-source-control'
import type { Database } from './db'
import {
  accountDeletionFences,
  conversationHistoryClassifications as decisions,
  conversationHistoryClassificationHeads as heads,
  conversationHistoryItems as items,
  learningConversations,
  teacherThreads,
} from './schema'

type Decision = typeof decisions.$inferSelect
function commandHash(actor: string, command: ClassifyConversationHistory) {
  return sha256Hex(stableJson({ purpose: 'classify_conversation_history_v1', actor, command }))
}
export function selectConversationHistoryIdentity(
  kind: 'adult_account' | 'learner_profile',
  record: HistoryIdentityRecord,
) {
  if (kind === 'learner_profile') {
    if (
      record.profile?.status !== 'active' ||
      (record.creation &&
        record.creation.creatorAccountId !== record.profile.recordCreatorAccountId)
    )
      throw new HistoryClassificationReviewRequiredError()
    return {
      identity: {
        kind,
        profileId: record.id,
        creatorAccountSnapshotId: record.profile.recordCreatorAccountId,
      } as const,
      createdAt: record.profile.createdAt,
    }
  }
  if (record.account?.status !== 'active' || record.account.removalMarked)
    throw new HistoryClassificationReviewRequiredError()
  return { identity: { kind, accountId: record.id } as const, createdAt: record.account.createdAt }
}
export function conversationHistoryClassificationView(
  row: Decision,
): ConversationHistoryClassificationView {
  const records = HistoryIdentityRecordsSchema.parse(row.identityRecords),
    record = records[0]
  if (
    records.length !== 1 ||
    !record ||
    record.id !== row.sourceUserId ||
    sha256Hex(canonicalHistoryIdentityRecords(records)) !== row.identityHash
  )
    throw new HistoryClassificationConflictError()
  let decision: ConversationHistoryClassificationView['decision'] = { state: 'needs_review' }
  if (row.state === 'classified') {
    if (!row.subjectKind || row.scopeKey !== 'profile')
      throw new HistoryClassificationConflictError()
    const selected = selectConversationHistoryIdentity(row.subjectKind, record).identity,
      creator =
        selected.kind === 'learner_profile' ? selected.creatorAccountSnapshotId : selected.accountId
    if (row.creatorAccountSnapshotId !== creator) throw new HistoryClassificationConflictError()
    decision = { state: 'classified', identity: selected, scopeKey: 'profile' }
  } else if (row.subjectKind || row.creatorAccountSnapshotId || row.scopeKey)
    throw new HistoryClassificationConflictError()
  return {
    id: row.id,
    planId: row.planId,
    conversationId: row.conversationId,
    sourceUserId: row.sourceUserId,
    sourceHash: row.sourceHash,
    identityHash: row.identityHash,
    decision,
    replaces: row.replacesId,
    reviewedBy: row.actorId,
    createdAt: row.createdAt.toISOString(),
  }
}

/** Explicit administrative decision only. No conversation import, license, guardian substitution or GET materialization. */
export class DrizzleConversationHistoryClassificationRepository
  implements ConversationHistoryClassificationRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async classify(input: HistoryIdentityInspection, commandInput: ClassifyConversationHistory) {
    const command = ClassifyConversationHistorySchema.parse(commandInput),
      source = captureHistoryIdentitySource(
        input,
        { actor: input.request.actor, ids: [command.subjectId] },
        this.clock,
      ),
      inspection = source.inspection,
      record = inspection.records[0]
    if (!record) throw new HistoryClassificationConflictError()
    const possibleAccounts = [
      record.account?.id,
      record.profile?.recordCreatorAccountId,
      record.creation?.creatorAccountId,
    ].filter((id): id is string => id !== undefined)
    try {
      return await withConversationHistoryAuthority(
        this.db,
        inspection.operator,
        this.clock,
        true,
        async (tx, authority, at) => {
          const actor = authority.request.actor,
            digest = commandHash(actor.userId, command)
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`history-classification-op:${command.id}`},0))`,
          )
          const [previous] = await tx.select().from(decisions).where(eq(decisions.id, command.id)),
            plan = await readConversationHistoryPlan(tx, command.planId),
            candidate = plan.candidates.find((row) => row.id === command.conversationId)
          if (
            !candidate ||
            plan.sourceHash !== command.expectedPlanHash ||
            candidate.sourceHash !== command.expectedSourceHash ||
            candidate.subjectId !== command.subjectId
          )
            throw new HistoryClassificationConflictError()
          if (previous) {
            const redaction = await verifiedConversationRedaction(tx, 'classification', previous.id)
            if (
              previous.requestHash !== digest ||
              previous.actorId !== actor.userId ||
              previous.planId !== command.planId ||
              previous.conversationId !== command.conversationId ||
              previous.sourceUserId !== command.subjectId ||
              previous.planHash !== command.expectedPlanHash ||
              previous.sourceHash !== command.expectedSourceHash ||
              previous.identityHash !== command.expectedIdentityHash ||
              (previous.reason !== command.reason && !redaction) ||
              previous.replacesId !== command.replaces ||
              previous.state !== command.decision.state ||
              previous.audience !== candidate.audience ||
              (command.decision.state === 'classified' &&
                previous.subjectKind !== command.decision.subjectKind)
            )
              throw new HistoryClassificationConflictError()
            const classification = conversationHistoryClassificationView(previous)
            source.assertCurrent()
            return { classification, state: 'replayed' as const }
          }
          if (inspection.snapshotHash !== command.expectedIdentityHash)
            throw new HistoryClassificationConflictError()
          let identity: LearningStorageIdentity | null = null,
            sourceCreatedAt: string | null = null
          if (command.decision.state === 'classified') {
            const selected = selectConversationHistoryIdentity(command.decision.subjectKind, record)
            identity = selected.identity
            sourceCreatedAt = selected.createdAt
            if (
              (identity.kind === 'learner_profile' && candidate.audience !== 'kids') ||
              (identity.kind === 'adult_account' &&
                candidate.historicalAccountId !== null &&
                candidate.historicalAccountId !== identity.accountId)
            )
              throw new HistoryClassificationReviewRequiredError()
            if (identity.kind === 'learner_profile')
              await lockCanonicalLearnerProfile(
                tx,
                {
                  profileId: identity.profileId,
                  creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
                },
                at,
              )
            else {
              const [fence] = await tx
                .select({ id: accountDeletionFences.accountId })
                .from(accountDeletionFences)
                .where(eq(accountDeletionFences.accountId, identity.accountId))
              if (fence) throw new HistoryClassificationReviewRequiredError()
            }
          }
          await lockConversationSource(tx, false)
          if ((await readConversationSourceControl(tx)).mode === 'canonical')
            throw new ConversationSourceConflictError()
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`history-classification-conversation:${command.conversationId}`},0))`,
          )
          await tx
            .select()
            .from(items)
            .where(
              and(
                eq(items.planId, command.planId),
                eq(items.conversationId, command.conversationId),
              ),
            )
            .for('update')
          const [head] = await tx
              .select()
              .from(heads)
              .where(eq(heads.conversationId, command.conversationId)),
            [existing] = await tx
              .select({ id: learningConversations.id })
              .from(learningConversations)
              .where(eq(learningConversations.id, command.conversationId))
          if ((head?.classificationId ?? null) !== command.replaces || existing)
            throw new HistoryClassificationConflictError()
          source.assertCurrent()
          const creator =
              identity?.kind === 'learner_profile'
                ? identity.creatorAccountSnapshotId
                : (identity?.accountId ?? null),
            eligibleSource =
              command.decision.state === 'classified'
                ? sql`
            and legacy.created_at >= ${sourceCreatedAt}::timestamptz
            and ((legacy.context_type='general' and legacy.context_ref is null) or (legacy.context_type<>'general' and legacy.context_ref is not null and char_length(legacy.context_ref) between 1 and 500))
            and legacy.workflow_status in ('waiting_teacher','waiting_student','resolved')`
                : sql``,
            inserted = await tx.execute<{ id: string }>(sql`
            insert into ${decisions}(id,plan_id,conversation_id,source_user_id,request_hash,plan_hash,source_hash,identity_hash,
              identity_records,state,subject_kind,creator_account_snapshot_id,audience,scope_key,reason,replaces_id,
              actor_id,actor_session_snapshot_id,actor_version,actor_role,authority_checked_at,authority_valid_until,created_at)
            select ${command.id}::uuid,${command.planId}::uuid,legacy.id,legacy.user_id,${digest},${command.expectedPlanHash},${command.expectedSourceHash},${inspection.snapshotHash},
              ${JSON.stringify(inspection.records)}::jsonb,${command.decision.state},${identity?.kind ?? null},${creator}::uuid,legacy.audience,${identity ? 'profile' : null},${command.reason},${command.replaces}::uuid,
              ${actor.userId}::uuid,${actor.sessionId}::uuid,${authority.userVersion}::integer,${authority.role},${authority.checkedAt}::timestamptz,${authority.validUntil}::timestamptz,${at.toISOString()}::timestamptz
            from ${teacherThreads} legacy where legacy.id=${command.conversationId}::uuid and legacy.user_id=${command.subjectId}::uuid
              and ${legacyConversationHashSql()}=${command.expectedSourceHash} ${eligibleSource}
            returning id`)
          if (inserted.length !== 1) throw new HistoryClassificationReviewRequiredError()
          const [stillCurrent] = await tx.execute<{ hash: string }>(
            sql`select ${legacyConversationHashSql()} as hash from ${teacherThreads} legacy where legacy.id=${command.conversationId}::uuid`,
          )
          if (stillCurrent?.hash !== command.expectedSourceHash)
            throw new HistoryClassificationConflictError()
          await tx
            .insert(heads)
            .values({
              conversationId: command.conversationId,
              planId: command.planId,
              classificationId: command.id,
            })
            .onConflictDoUpdate({
              target: heads.conversationId,
              set: { planId: command.planId, classificationId: command.id },
            })
          const [stored] = await tx.select().from(decisions).where(eq(decisions.id, command.id))
          if (!stored) throw new HistoryClassificationConflictError()
          const classification = conversationHistoryClassificationView(stored)
          source.assertCurrent()
          return { classification, state: 'recorded' as const }
        },
        possibleAccounts,
      )
    } catch (cause) {
      if (cause instanceof LearningConflictError) throw new HistoryClassificationConflictError()
      throw cause
    }
  }
}
