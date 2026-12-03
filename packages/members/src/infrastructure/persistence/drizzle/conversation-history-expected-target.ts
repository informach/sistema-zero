import { sql } from 'drizzle-orm'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import { teacherMessages, teacherThreadStaffReads, teacherThreads } from './schema'

/** Independent expected projection from the legacy source, not a hash of the copied destination. */
export async function readExpectedConversationTargetHash(
  tx: ConversationHistoryTransaction,
  id: string,
  identity: { subjectKind: 'adult_account' | 'learner_profile'; creatorAccountSnapshotId: string },
) {
  const [row] = await tx.execute<{ hash: string }>(sql`
    with ordered as materialized (
      select m.*,row_number() over(order by m.created_at,m.id)::integer as sequence
      from ${teacherMessages} m where m.thread_id=${id}::uuid
    ), expected as (
      select jsonb_build_object(
        'conversation',jsonb_build_object(
          'id',legacy.id,'subjectKind',${identity.subjectKind}::text,'subjectId',legacy.user_id,
          'creatorAccountSnapshotId',${identity.creatorAccountSnapshotId}::uuid,
          'audience',legacy.audience,'scopeKey','profile','contextType',legacy.context_type,
          'contextRef',legacy.context_ref,'broadcastId',legacy.broadcast_id,'workflowStatus',legacy.workflow_status,
          'lastMessageSequence',(select count(*)::int from ordered),
          'studentReadSequence',coalesce((select max(sequence) from ordered where created_at<=coalesce(legacy.student_last_read_at,'epoch'::timestamptz)),0),
          'courseId',legacy.course_id,'lessonId',legacy.lesson_id,'title',legacy.title,
          'lastMessageAt',legacy.last_message_at,'studentLastReadAt',legacy.student_last_read_at,
          'teacherLastReadAt',legacy.teacher_last_read_at,'createdAt',legacy.created_at),
        'messages',coalesce((select jsonb_agg(jsonb_build_object(
          'id',m.id,'sequence',m.sequence,'conversationId',m.thread_id,'authorRole',m.author_role,
          'authorId',m.author_id,'authorName',m.author_name,'body',m.body,'spoken',m.spoken,
          'helpContext',m.help_context,'request',NULL,'createdAt',m.created_at) order by m.sequence) from ordered m),'[]'::jsonb),
        'staffReads',coalesce((select jsonb_agg(jsonb_build_object(
          'conversationId',r.thread_id,'staffUserId',r.staff_user_id,'readAt',r.read_at,
          'readSequence',coalesce((select max(sequence) from ordered where created_at<=r.read_at),0)
        ) order by r.staff_user_id) from ${teacherThreadStaffReads} r where r.thread_id=legacy.id),'[]'::jsonb)
      ) as document from ${teacherThreads} legacy where legacy.id=${id}::uuid
    ) select encode(sha256(convert_to(document::text,'UTF8')),'hex') as hash from expected
  `)
  return row?.hash ?? null
}
