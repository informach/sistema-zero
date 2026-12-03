import type { HistoryIdentityInspection } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import {
  ConversationHistoryImportConflictError,
  type ImportConversationHistory,
  ImportConversationHistorySchema,
} from '../../../domain/conversations/conversation-history-import'
import { captureHistoryIdentitySource } from '../../../domain/conversations/history-identity-source'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { ConversationHistoryImportRepository } from '../../../domain/ports/conversation-history-import-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import { lockExistingCanonicalLearnerProfile } from './canonical-learner-profile'
import {
  assertConversationHistoryBackupRetained,
  readConversationHistoryBackup,
} from './conversation-history-backup-record'
import { withConversationHistoryAuthority } from './conversation-history-context'
import {
  type ConversationImportResult,
  conversationHistoryImportReceipt,
  conversationImportCommandHash,
  conversationImportResultHash,
  readConversationHistoryImport,
} from './conversation-history-import-record'
import { readConversationHistoryPlan } from './conversation-history-plan.repository'
import { resolveReviewedConversationIdentity } from './conversation-history-reviewed-identity'
import { legacyConversationHashSql } from './conversation-history-source'
import { readConversationHistoryTargetHash } from './conversation-history-target'
import { lockFrozenConversationSource } from './conversation-source-control'
import type { Database } from './db'
import {
  accountDeletionFences,
  learningConversations as conversations,
  conversationHistoryClassifications as decisions,
  conversationHistoryClassificationHeads as heads,
  conversationHistoryImports as imports,
  conversationHistoryItems as items,
  learningConversationMessages as messages,
  learningConversationStaffReads as staffReads,
  teacherMessages,
  teacherThreadStaffReads,
  teacherThreads,
} from './schema'
import { sqlFailureMatches } from './transient-sql-failure'

/** Translate known integrity failures before the enclosing private boundary removes SQL details. */
async function withImportConflict<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (cause) {
    if (
      cause instanceof LearningConflictError ||
      sqlFailureMatches(cause, ['23505', '23503', '23514', '22001', '22003'])
    )
      throw new ConversationHistoryImportConflictError()
    throw cause
  }
}

/** One reviewed item, atomically. No dual writer, grants, XP or operational activation. */
export class DrizzleConversationHistoryImportRepository
  implements ConversationHistoryImportRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async import(input: HistoryIdentityInspection, commandInput: ImportConversationHistory) {
    const command = ImportConversationHistorySchema.parse(commandInput),
      source = captureHistoryIdentitySource(
        input,
        { actor: input.request.actor, ids: [command.subjectId] },
        this.clock,
      ),
      inspection = source.inspection,
      record = inspection.records[0]
    if (!record) throw new ConversationHistoryImportConflictError()
    const accounts = [
      record.account?.id,
      record.profile?.recordCreatorAccountId,
      record.creation?.creatorAccountId,
    ].filter((id): id is string => id !== undefined)
    return await withConversationHistoryAuthority(
      this.db,
      inspection.operator,
      this.clock,
      true,
      (tx, authority, at) =>
        withImportConflict(async () => {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`history-import-op:${command.id}`},0))`,
          )
          const previous = await readConversationHistoryImport(tx, command.id, this.clock),
            requestHash = conversationImportCommandHash(authority.request.actor.userId, command)
          if (previous) {
            if (
              previous.row.actorId !== authority.request.actor.userId ||
              previous.row.requestHash !== requestHash ||
              (!previous.erased && stableJson(previous.command) !== stableJson(command))
            )
              throw new ConversationHistoryImportConflictError()
            source.assertCurrent()
            return conversationHistoryImportReceipt(previous, 'replayed')
          }
          const plan = await readConversationHistoryPlan(tx, command.planId),
            candidate = plan.candidates.find((row) => row.id === command.conversationId),
            [reviewed] = await tx
              .select()
              .from(decisions)
              .where(eq(decisions.id, command.classificationId))
          if (
            !candidate ||
            plan.sourceHash !== command.expectedPlanHash ||
            candidate.sourceHash !== command.expectedSourceHash ||
            candidate.subjectId !== command.subjectId ||
            !reviewed ||
            reviewed.conversationId !== command.conversationId ||
            reviewed.sourceUserId !== command.subjectId ||
            reviewed.sourceHash !== command.expectedSourceHash
          )
            throw new ConversationHistoryImportConflictError()
          const qualified = resolveReviewedConversationIdentity(reviewed, record)
          if (!qualified) throw new ConversationHistoryImportConflictError()
          const identity = qualified.identity,
            creator =
              identity.kind === 'learner_profile'
                ? identity.creatorAccountSnapshotId
                : identity.accountId
          if (identity.kind === 'learner_profile')
            await lockExistingCanonicalLearnerProfile(tx, {
              profileId: identity.profileId,
              creatorAccountSnapshotId: creator,
            })
          else {
            const [fence] = await tx
              .select()
              .from(accountDeletionFences)
              .where(eq(accountDeletionFences.accountId, identity.accountId))
            if (fence) throw new ConversationHistoryImportConflictError()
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
              .where(eq(heads.conversationId, command.conversationId)),
            [alreadyImported] = await tx
              .select({ id: imports.id })
              .from(imports)
              .where(eq(imports.conversationId, command.conversationId))
          if (
            head?.classificationId !== reviewed.id ||
            head.planId !== reviewed.planId ||
            alreadyImported
          )
            throw new ConversationHistoryImportConflictError()
          const backup = await readConversationHistoryBackup(tx, command.backupId, this.clock)
          assertConversationHistoryBackupRetained(backup, this.clock())
          if (
            !backup ||
            backup.conversationId !== command.conversationId ||
            backup.sourceUserId !== command.subjectId ||
            backup.sourceHash !== command.expectedSourceHash ||
            backup.freezeVersion !== command.expectedFreezeVersion ||
            backup.messageCount !== candidate.messageCount ||
            backup.staffReadCount !== candidate.staffReadCount
          )
            throw new ConversationHistoryImportConflictError()
          const [legacy] = await tx.execute<{
            hash: string
            contextType: string
            contextRef: string | null
            valid: boolean
          }>(sql`
          select ${legacyConversationHashSql()} as hash,legacy.context_type as "contextType",legacy.context_ref as "contextRef",
            ((legacy.context_type='general' and legacy.context_ref is null) or
             (legacy.context_type<>'general' and legacy.context_ref is not null and char_length(legacy.context_ref) between 1 and 500))
            and legacy.workflow_status in ('waiting_teacher','waiting_student','resolved')
            and isfinite(legacy.created_at) and isfinite(legacy.last_message_at)
            and (legacy.student_last_read_at is null or isfinite(legacy.student_last_read_at))
            and (legacy.teacher_last_read_at is null or isfinite(legacy.teacher_last_read_at))
            and not exists(select 1 from ${teacherMessages} m where m.thread_id=legacy.id and (m.created_at<'epoch'::timestamptz or not isfinite(m.created_at)))
            and not exists(select 1 from ${teacherThreadStaffReads} r where r.thread_id=legacy.id and not isfinite(r.read_at)) as valid
          from ${teacherThreads} legacy where legacy.id=${command.conversationId}::uuid and legacy.user_id=${command.subjectId}::uuid`)
          if (!legacy?.valid || legacy.hash !== command.expectedSourceHash)
            throw new ConversationHistoryImportConflictError()
          if (legacy.contextRef !== null) {
            const key = stableJson([
              identity.kind,
              command.subjectId,
              candidate.audience,
              'profile',
              legacy.contextType,
              legacy.contextRef,
            ])
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`learning-conversation:${key}`},0))`,
            )
          }
          const [existing] = await tx
            .select({ id: conversations.id })
            .from(conversations)
            .where(eq(conversations.id, command.conversationId))
            .for('update')
          if (existing) throw new ConversationHistoryImportConflictError()
          source.assertCurrent()
          const inserted = await tx.execute<{ id: string }>(sql`
          with ordered as materialized (
            select row_number() over(order by m.created_at,m.id)::integer as sequence,m.created_at from ${teacherMessages} m where m.thread_id=${command.conversationId}::uuid
          ) insert into ${conversations}(id,subject_kind,subject_id,creator_account_snapshot_id,audience,scope_key,context_type,context_ref,broadcast_id,
            workflow_status,last_message_sequence,student_read_sequence,course_id,lesson_id,title,last_message_at,student_last_read_at,teacher_last_read_at,created_at)
          select legacy.id,${identity.kind},legacy.user_id,${creator}::uuid,legacy.audience,'profile',legacy.context_type,legacy.context_ref,legacy.broadcast_id,
            legacy.workflow_status,(select count(*)::integer from ordered),
            coalesce((select max(sequence) from ordered where created_at<=coalesce(legacy.student_last_read_at,'epoch'::timestamptz)),0),
            legacy.course_id,legacy.lesson_id,legacy.title,legacy.last_message_at,legacy.student_last_read_at,legacy.teacher_last_read_at,legacy.created_at
          from ${teacherThreads} legacy where legacy.id=${command.conversationId}::uuid and ${legacyConversationHashSql()}=${command.expectedSourceHash} returning id`)
          if (inserted.length !== 1) throw new ConversationHistoryImportConflictError()
          const copiedMessages = await tx.execute<{ id: string }>(sql`
          insert into ${messages}(id,sequence,conversation_id,author_role,author_id,author_name,body,spoken,help_context,request,created_at)
          select m.id,row_number() over(order by m.created_at,m.id)::integer,m.thread_id,m.author_role,m.author_id,m.author_name,m.body,m.spoken,m.help_context,NULL,m.created_at
          from ${teacherMessages} m where m.thread_id=${command.conversationId}::uuid returning id`),
            copiedReads = await tx.execute<{ id: string }>(sql`
          insert into ${staffReads}(conversation_id,staff_user_id,read_at,read_sequence)
          select r.thread_id,r.staff_user_id,r.read_at,coalesce((select max(m.sequence) from ${messages} m where m.conversation_id=r.thread_id and m.created_at<=r.read_at),0)
          from ${teacherThreadStaffReads} r where r.thread_id=${command.conversationId}::uuid returning conversation_id as id`)
          if (
            copiedMessages.length !== candidate.messageCount ||
            copiedReads.length !== candidate.staffReadCount
          )
            throw new ConversationHistoryImportConflictError()
          const targetHash = await readConversationHistoryTargetHash(tx, command.conversationId)
          if (!targetHash) throw new ConversationHistoryImportConflictError()
          source.assertCurrent()
          assertConversationHistoryBackupRetained(backup, this.clock())
          const result: ConversationImportResult = {
            id: command.id,
            sourceVersion: 'teacher-conversations-v1',
            targetVersion: 'learning-conversations-v1',
            planId: command.planId,
            conversationId: command.conversationId,
            sourceUserId: command.subjectId,
            subjectKind: identity.kind,
            creatorAccountSnapshotId: creator,
            audience: candidate.audience,
            scopeKey: 'profile',
            classificationPlanId: reviewed.planId,
            classificationId: reviewed.id,
            backupId: backup.id,
            freezeVersion: command.expectedFreezeVersion,
            sourceHash: command.expectedSourceHash,
            targetHash,
            requestHash,
            identityHash: inspection.snapshotHash,
            identityRecords: inspection.records,
            command,
            messageCount: copiedMessages.length,
            staffReadCount: copiedReads.length,
            actorId: authority.request.actor.userId,
            actorSessionSnapshotId: authority.request.actor.sessionId,
            actorVersion: authority.userVersion,
            actorRole: authority.role,
            authorityCheckedAt: new Date(authority.checkedAt),
            authorityValidUntil: new Date(authority.validUntil),
            importedAt: at,
          }
          await tx
            .insert(imports)
            .values({ ...result, resultHash: conversationImportResultHash(result) })
          const stored = await readConversationHistoryImport(tx, command.id, this.clock)
          if (!stored) throw new ConversationHistoryImportConflictError()
          source.assertCurrent()
          assertConversationHistoryBackupRetained(backup, this.clock())
          return conversationHistoryImportReceipt(stored, 'recorded')
        }),
      accounts,
    )
  }
}
