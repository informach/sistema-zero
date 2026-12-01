import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { sql } from 'drizzle-orm'
import {
  type SystemTeamConversationInboxQuery,
  SystemTeamConversationInboxQuerySchema,
  type SystemTeamConversationSummary,
} from '../../../domain/conversations/system-team-conversation-inbox'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { SystemTeamConversationInboxReader } from '../../../domain/ports/system-team-conversation-inbox-reader.port'
import type { Database } from './db'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  conversationHistoryImports,
  courses,
  learningConversationMessages,
  learningConversationStaffReads,
  learningConversations,
  teacherThreads,
} from './schema'
import { withSystemTeamConversationRead } from './system-team-conversation-context'

type InboxRow = Omit<SystemTeamConversationSummary, 'subject'> & {
  subjectKind: 'adult_account' | 'learner_profile'
  subjectId: string
}

/** Prepared global platform team inbox. Fixed personal scope; organization staff cannot use this contract. */
export class DrizzleSystemTeamConversationInboxReader implements SystemTeamConversationInboxReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(authority: ResolvedStaffConversationAuthorization, input: SystemTeamConversationInboxQuery) {
    const query = SystemTeamConversationInboxQuerySchema.parse(input)
    return withSystemTeamConversationRead(this.db, authority, this.clock, async (tx, staffId) => {
      const [pending] = await tx.execute<{ present: boolean }>(sql`select exists(
        select 1 from ${teacherThreads} legacy where not exists(
          select 1 from ${conversationHistoryImports} i join ${learningConversations} c on c.id=i.conversation_id
          where i.conversation_id=legacy.id and i.source_user_id=legacy.user_id and i.audience=legacy.audience
            and c.subject_kind=i.subject_kind and c.subject_id=i.source_user_id and c.audience=i.audience
            and c.creator_account_snapshot_id=i.creator_account_snapshot_id and c.scope_key=i.scope_key
        )) as present`)
      if (pending?.present) throw new LearningSubjectClassificationRequiredError()
      const unread = sql`exists(select 1 from ${learningConversationMessages} incoming where incoming.conversation_id=c.id
        and incoming.author_role='student' and incoming.sequence>coalesce(r.read_sequence,0))`,
        base = sql`from ${learningConversations} c
          left join ${learningConversationStaffReads} r on r.conversation_id=c.id and r.staff_user_id=${staffId}::uuid
          where c.scope_key='profile' and c.audience=${query.audience}
          and ((c.subject_kind='learner_profile' and exists(select 1 from ${canonicalLearnerProfiles} p
            where p.profile_id=c.subject_id and p.creator_account_snapshot_id=c.creator_account_snapshot_id and p.deleted_at is null))
            or(c.subject_kind='adult_account' and c.creator_account_snapshot_id=c.subject_id and not exists(
              select 1 from ${accountDeletionFences} f where f.account_id=c.subject_id)))
          and(c.broadcast_id is null or exists(select 1 from ${learningConversationMessages} incoming where incoming.conversation_id=c.id and incoming.author_role='student'))
          ${query.subject ? sql`and c.subject_kind=${query.subject.kind} and c.subject_id=${query.subject.kind === 'learner_profile' ? query.subject.profileId : query.subject.accountId}::uuid` : sql``}
          ${query.workflowStatus ? sql`and c.workflow_status=${query.workflowStatus}` : sql``}
          ${query.contextType ? sql`and c.context_type=${query.contextType}` : sql``}
          ${query.courseId ? sql`and c.course_id=${query.courseId}::uuid` : sql``}
          ${query.unreadOnly ? sql`and ${unread}` : sql``}`,
        [counts] = await tx.execute<{ total: number; unreadCount: number }>(
          sql`select count(*)::int as total,count(*) filter(where ${unread})::int as "unreadCount" ${base}`,
        ),
        rows = await tx.execute<InboxRow & Record<string, unknown>>(sql`
          select c.id,c.subject_kind as "subjectKind",c.subject_id as "subjectId",c.audience,
          c.context_type as "contextType",c.context_ref as "contextRef",c.workflow_status as "workflowStatus",
          c.course_id as "courseId",(select title from ${courses} course where course.id=c.course_id) as "courseTitle",
          c.lesson_id as "lessonId",c.title,c.last_message_sequence as "lastMessageSequence",
          to_char(c.last_message_at,'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "lastMessageAt",
          to_char(c.created_at,'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt",
          (select left(m.body,140) from ${learningConversationMessages} m where m.conversation_id=c.id and m.sequence=c.last_message_sequence) as "lastMessagePreview",
          (select m.author_role from ${learningConversationMessages} m where m.conversation_id=c.id and m.sequence=c.last_message_sequence) as "lastMessageRole",
          (select count(*)::int from ${learningConversationMessages} m where m.conversation_id=c.id) as "messageCount",
          ${unread} as unread ${base}
          ${query.before ? sql`and (c.last_message_at,c.id)<(${query.before.lastMessageAt}::timestamptz,${query.before.id}::uuid)` : sql``}
          order by c.last_message_at desc,c.id desc limit ${query.limit + 1}`),
        page = Array.from(rows).slice(0, query.limit),
        last = page[page.length - 1]
      return {
        conversations: page.map(({ subjectKind, subjectId, ...row }) => ({
          ...row,
          subject:
            subjectKind === 'learner_profile'
              ? { kind: subjectKind, profileId: subjectId }
              : { kind: subjectKind, accountId: subjectId },
        })),
        total: counts?.total ?? 0,
        unreadCount: counts?.unreadCount ?? 0,
        nextCursor:
          rows.length > query.limit && last
            ? { lastMessageAt: last.lastMessageAt, id: last.id }
            : null,
      }
    })
  }
}
