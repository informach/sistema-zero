import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  HistoryIdentityRecordsSchema,
} from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import {
  type BackupConversationHistory,
  BackupConversationHistorySchema,
  ConversationHistoryBackupConflictError,
} from '../../../domain/conversations/conversation-history-backup'
import { captureHistoryIdentitySource } from '../../../domain/conversations/history-identity-source'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { ConversationHistoryBackupRepository } from '../../../domain/ports/conversation-history-backup-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import {
  BACKUP_DAY_MS,
  conversationBackupCommandHash,
  conversationHistoryBackupReceipt,
  readConversationHistoryBackup,
} from './conversation-history-backup-record'
import {
  conversationHistoryClassificationView,
  selectConversationHistoryIdentity,
} from './conversation-history-classification.repository'
import { withConversationHistoryAuthority } from './conversation-history-context'
import { readConversationHistoryPlan } from './conversation-history-plan.repository'
import {
  legacyConversationDocumentSql,
  legacyConversationHashSql,
} from './conversation-history-source'
import { lockFrozenConversationSource } from './conversation-source-control'
import type { Database } from './db'
import {
  accountDeletionFences,
  conversationHistoryBackups as backups,
  canonicalLearnerProfiles,
  conversationHistoryClassifications as decisions,
  conversationHistoryClassificationHeads as heads,
  conversationHistoryItems as items,
  teacherThreads,
} from './schema'

/** Private SQL image with explicit retention. No import, namespace creation, R2 or public payload. */
export class DrizzleConversationHistoryBackupRepository
  implements ConversationHistoryBackupRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async create(input: HistoryIdentityInspection, commandInput: BackupConversationHistory) {
    const command = BackupConversationHistorySchema.parse(commandInput),
      source = captureHistoryIdentitySource(
        input,
        { actor: input.request.actor, ids: [command.subjectId] },
        this.clock,
      ),
      inspection = source.inspection,
      record = inspection.records[0]
    if (!record) throw new ConversationHistoryBackupConflictError()
    const accounts = [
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
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`history-backup-op:${command.id}`},0))`,
          )
          const plan = await readConversationHistoryPlan(tx, command.planId),
            candidate = plan.candidates.find((row) => row.id === command.conversationId)
          if (
            !candidate ||
            candidate.subjectId !== command.subjectId ||
            candidate.sourceHash !== command.expectedSourceHash ||
            plan.sourceHash !== command.expectedPlanHash
          )
            throw new ConversationHistoryBackupConflictError()
          const previous = await readConversationHistoryBackup(tx, command.id, this.clock),
            requestHash = conversationBackupCommandHash(authority.request.actor.userId, command)
          if (previous) {
            if (
              previous.actorId !== authority.request.actor.userId ||
              previous.requestHash !== requestHash ||
              stableJson(previous.command) !== stableJson(command)
            )
              throw new ConversationHistoryBackupConflictError()
            source.assertCurrent()
            return conversationHistoryBackupReceipt(previous, 'replayed')
          }
          // Validate historical decision and current identity before lifecycle/source/conversation locks.
          const [reviewed] = await tx
            .select()
            .from(decisions)
            .where(eq(decisions.id, command.classificationId))
          if (
            !reviewed ||
            reviewed.conversationId !== command.conversationId ||
            reviewed.sourceUserId !== command.subjectId ||
            reviewed.sourceHash !== command.expectedSourceHash
          )
            throw new ConversationHistoryBackupConflictError()
          const view = conversationHistoryClassificationView(reviewed)
          if (view.decision.state !== 'classified')
            throw new ConversationHistoryBackupConflictError()
          const original = HistoryIdentityRecordsSchema.parse(reviewed.identityRecords)[0],
            currentIdentity = selectConversationHistoryIdentity(view.decision.identity.kind, record)
          if (
            !original ||
            currentIdentity.createdAt !==
              selectConversationHistoryIdentity(view.decision.identity.kind, original).createdAt ||
            stableJson(currentIdentity.identity) !== stableJson(view.decision.identity) ||
            (view.decision.identity.kind === 'learner_profile' &&
              stableJson(original.creation) !== stableJson(record.creation))
          )
            throw new ConversationHistoryBackupConflictError()
          if (currentIdentity.identity.kind === 'learner_profile') {
            const identity = currentIdentity.identity,
              [canonical] = await tx
                .select()
                .from(canonicalLearnerProfiles)
                .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
                .for('share')
            if (
              !canonical ||
              canonical.deletedAt ||
              canonical.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId
            )
              throw new LearnerProfileConflictError()
          } else {
            const [fence] = await tx
              .select()
              .from(accountDeletionFences)
              .where(eq(accountDeletionFences.accountId, currentIdentity.identity.accountId))
            if (fence) throw new ConversationHistoryBackupConflictError()
          }
          await lockFrozenConversationSource(tx, command.expectedFreezeVersion)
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
            .where(eq(heads.conversationId, command.conversationId))
          if (head?.classificationId !== reviewed.id || head.planId !== reviewed.planId)
            throw new ConversationHistoryBackupConflictError()
          source.assertCurrent()
          const expiresAt = new Date(at.getTime() + command.retentionDays * BACKUP_DAY_MS),
            inserted = await tx.execute<{ id: string }>(sql`
          insert into ${backups}(id,source_version,plan_id,conversation_id,source_user_id,classification_plan_id,classification_id,
            freeze_version,source_hash,request_hash,identity_hash,identity_records,command,payload,message_count,staff_read_count,
            actor_id,actor_session_snapshot_id,actor_version,actor_role,authority_checked_at,authority_valid_until,created_at,expires_at)
          select ${command.id}::uuid,'teacher-conversations-v1',${command.planId}::uuid,legacy.id,legacy.user_id,${reviewed.planId}::uuid,${reviewed.id}::uuid,
            ${command.expectedFreezeVersion}::integer,${command.expectedSourceHash},${requestHash},${inspection.snapshotHash},${canonicalHistoryIdentityRecords(inspection.records)}::jsonb,
            ${JSON.stringify(command)}::jsonb,${legacyConversationDocumentSql()},${candidate.messageCount}::integer,${candidate.staffReadCount}::integer,
            ${authority.request.actor.userId}::uuid,${authority.request.actor.sessionId}::uuid,${authority.userVersion}::integer,${authority.role},
            ${authority.checkedAt}::timestamptz,${authority.validUntil}::timestamptz,${at.toISOString()}::timestamptz,${expiresAt.toISOString()}::timestamptz
          from ${teacherThreads} legacy where legacy.id=${command.conversationId}::uuid and legacy.user_id=${command.subjectId}::uuid
            and ${legacyConversationHashSql()}=${command.expectedSourceHash} returning id`)
          if (inserted.length !== 1) throw new ConversationHistoryBackupConflictError()
          const stored = await readConversationHistoryBackup(tx, command.id, this.clock)
          if (!stored) throw new ConversationHistoryBackupConflictError()
          source.assertCurrent()
          return conversationHistoryBackupReceipt(stored, 'recorded')
        },
        accounts,
      )
    } catch (cause) {
      if (cause instanceof LearningConflictError) throw new ConversationHistoryBackupConflictError()
      throw cause
    }
  }
}
