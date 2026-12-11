import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { asc, inArray, sql } from 'drizzle-orm'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../../domain/conversations/staff-conversation-authorization'
import {
  type MarkSystemTeamConversationsRead,
  MarkSystemTeamConversationsReadSchema,
} from '../../../domain/conversations/system-team-conversation-read'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { SystemTeamConversationReadRepository } from '../../../domain/ports/system-team-conversation-read-repository.port'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import { lockExistingCanonicalLearnerProfile } from './canonical-learner-profile'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { lockInstitutionalSubjectOn } from './institutional-subject-origin'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  learningConversations as conversations,
  learningConversationMessages as messages,
  learningConversationStaffReads as reads,
} from './schema'
import { schoolOwnedHelpConversation } from './school-owned-help-conversation'
import { transientSqlFailure } from './transient-sql-failure'

/** One atomic bounded batch; no synthetic learner authority or materialization. */
export class DrizzleSystemTeamConversationReadRepository
  implements SystemTeamConversationReadRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async mark(
    input: ResolvedStaffConversationAuthorization,
    commandInput: MarkSystemTeamConversationsRead,
  ) {
    const command = MarkSystemTeamConversationsReadSchema.parse(commandInput),
      current = captureStaffConversationWindow(input, 'read', this.clock),
      staffId = current.authorization.request.actor.userId,
      ids = command.items.map((item) => item.conversationId)
    try {
      return await this.db.transaction(async (tx) => {
        const remaining = Math.max(1, current.deadline - current.assertCurrent())
        await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
        await tx.execute(sql`set local time zone 'UTC'`)
        const selectedRows = await tx
            .select({
              row: conversations,
              schoolOwned: schoolOwnedHelpConversation(sql`members.learning_conversations.id`),
            })
            .from(conversations)
            .where(inArray(conversations.id, ids)),
          initial = selectedRows.map(({ row }) => row),
          selected = new Map(command.items.map((item) => [item.conversationId, item]))
        const assertTarget = (row: typeof conversations.$inferSelect) => {
          const item = selected.get(row.id)
          if (
            !item ||
            row.subjectKind !== item.subject.kind ||
            row.subjectId !==
              (item.subject.kind === 'learner_profile'
                ? item.subject.profileId
                : item.subject.accountId) ||
            row.audience !== command.audience ||
            row.scopeKey !== 'profile'
          )
            throw new ContentNotFoundError('Conversa não encontrada.')
          if (row.subjectKind === 'adult_account' && row.creatorAccountSnapshotId !== row.subjectId)
            throw new LearningConflictError()
        }
        if (initial.length !== ids.length)
          throw new ContentNotFoundError('Conversa não encontrada.')
        for (const row of initial) assertTarget(row)
        // A ajuda da oficina da escola é da escola (F2 da P1-14): a equipe do Sistema Zero não a marca.
        if (selectedRows.some(({ schoolOwned }) => schoolOwned))
          throw new ContentNotFoundError('Conversa não encontrada.')
        for (const id of [
          ...new Set([
            staffId,
            ...initial.flatMap((row) =>
              row.creatorAccountSnapshotId === null ? [] : [row.creatorAccountSnapshotId],
            ),
          ]),
        ].sort()) {
          current.assertCurrent()
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${id}`},0))`,
          )
        }
        const profiles = new Map<string, string | null>()
        for (const row of initial.filter((row) => row.subjectKind === 'learner_profile')) {
          const creator = profiles.get(row.subjectId)
          if (profiles.has(row.subjectId) && creator !== row.creatorAccountSnapshotId)
            throw new LearningConflictError()
          profiles.set(row.subjectId, row.creatorAccountSnapshotId)
        }
        for (const [profileId, creatorAccountSnapshotId] of [...profiles].sort(([a], [b]) =>
          a.localeCompare(b),
        )) {
          current.assertCurrent()
          if (creatorAccountSnapshotId === null) {
            await lockInstitutionalSubjectOn(tx, profileId)
            continue
          }
          await lockExistingCanonicalLearnerProfile(tx, {
            profileId,
            creatorAccountSnapshotId,
          })
        }
        current.assertCurrent()
        for (const id of new Set([
          staffId,
          ...initial
            .filter((row) => row.subjectKind === 'adult_account')
            .map((row) => row.subjectId),
        ]))
          await assertAdultNamespaceOpen(tx, id)
        await assertCanonicalConversationSource(tx)
        current.assertCurrent()
        const locked = await tx
          .select()
          .from(conversations)
          .where(inArray(conversations.id, ids))
          .orderBy(asc(conversations.id))
          .for('update')
        if (locked.length !== ids.length) throw new ContentNotFoundError('Conversa não encontrada.')
        const original = new Map(initial.map((row) => [row.id, row]))
        for (const row of locked) {
          assertTarget(row)
          if (original.get(row.id)?.creatorAccountSnapshotId !== row.creatorAccountSnapshotId)
            throw new LearningConflictError()
        }
        current.assertCurrent()
        const cuts = locked.map((row) => {
          const item = selected.get(row.id)
          if (!item) throw new LearningConflictError()
          if (item.throughSequence > row.lastMessageSequence) throw new LearningConflictError()
          return { conversation_id: row.id, through_sequence: item.throughSequence }
        })
        // As conversas já estão cercadas e travadas na mesma ordem. O corte e o watermark
        // são lidos e gravados em lote; timestamps permanecem no PostgreSQL, com microssegundos.
        // Nenhuma linha é gravada se algum corte positivo não possuir a mensagem correspondente.
        current.assertCurrent()
        const result = await tx.execute<{ id: string; readSequence: number; changed: boolean }>(sql`
          with requested as materialized (
            select * from jsonb_to_recordset(${JSON.stringify(cuts)}::jsonb)
              as cut(conversation_id uuid,through_sequence integer)
          ), observed as materialized (
            select c.id,cut.through_sequence,
              case when cut.through_sequence=0 then c.created_at else m.created_at end as read_at,
              previous.read_sequence as previous_sequence
            from requested cut join ${conversations} c on c.id=cut.conversation_id
            left join ${messages} m on m.conversation_id=c.id and m.sequence=cut.through_sequence
            left join ${reads} previous on previous.conversation_id=c.id and previous.staff_user_id=${staffId}::uuid
            where cut.through_sequence=0 or m.id is not null
          ), stored as (
            insert into ${reads}(conversation_id,staff_user_id,read_sequence,read_at)
            select id,${staffId}::uuid,through_sequence,read_at from observed
            where (select count(*) from observed)=${cuts.length}
            order by id
            on conflict(conversation_id,staff_user_id) do update set
              read_sequence=greatest(${reads.readSequence},excluded.read_sequence),read_at=greatest(${reads.readAt},excluded.read_at)
            returning conversation_id as id,read_sequence as "readSequence"
          )
          select stored.id,stored."readSequence",
            (observed.previous_sequence is null or stored."readSequence">observed.previous_sequence) as changed
          from stored join observed on observed.id=stored.id order by stored.id`)
        if (result.length !== cuts.length) throw new LearningConflictError()
        current.assertCurrent()
        return { conversations: [...result] }
      })
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
      return withPrivateLearningStorage(() => Promise.reject(cause))
    }
  }
}
