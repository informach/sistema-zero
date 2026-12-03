import { sql } from 'drizzle-orm'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import {
  learningConversationMessages,
  learningConversationStaffReads,
  learningConversations,
} from './schema'

/** Versioned projection of migrated fields only; unrelated future columns cannot rewrite the baseline. Alias canonical is caller-owned. */
export function conversationHistoryTargetDocumentSql() {
  return sql`jsonb_build_object(
    'conversation',jsonb_build_object('id',canonical.id,'subjectKind',canonical.subject_kind,'subjectId',canonical.subject_id,
      'creatorAccountSnapshotId',canonical.creator_account_snapshot_id,'audience',canonical.audience,'scopeKey',canonical.scope_key,
      'contextType',canonical.context_type,'contextRef',canonical.context_ref,'broadcastId',canonical.broadcast_id,
      'workflowStatus',canonical.workflow_status,'lastMessageSequence',canonical.last_message_sequence,'studentReadSequence',canonical.student_read_sequence,
      'courseId',canonical.course_id,'lessonId',canonical.lesson_id,'title',canonical.title,'lastMessageAt',canonical.last_message_at,
      'studentLastReadAt',canonical.student_last_read_at,'teacherLastReadAt',canonical.teacher_last_read_at,'createdAt',canonical.created_at),
    'messages',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'sequence',m.sequence,'conversationId',m.conversation_id,
      'authorRole',m.author_role,'authorId',m.author_id,'authorName',m.author_name,'body',m.body,'spoken',m.spoken,
      'helpContext',m.help_context,'request',m.request,'createdAt',m.created_at) order by m.sequence) from ${learningConversationMessages} m where m.conversation_id=canonical.id),'[]'::jsonb),
    'staffReads',coalesce((select jsonb_agg(jsonb_build_object('conversationId',r.conversation_id,'staffUserId',r.staff_user_id,
      'readAt',r.read_at,'readSequence',r.read_sequence) order by r.staff_user_id) from ${learningConversationStaffReads} r where r.conversation_id=canonical.id),'[]'::jsonb)
  )`
}
export function conversationHistoryTargetHashSql() {
  return sql`encode(sha256(convert_to(${conversationHistoryTargetDocumentSql()}::text,'UTF8')),'hex')`
}
export async function readConversationHistoryTargetHash(
  tx: ConversationHistoryTransaction,
  id: string,
) {
  const [row] = await tx.execute<{ hash: string }>(
    sql`select ${conversationHistoryTargetHashSql()} as hash from ${learningConversations} canonical where canonical.id=${id}::uuid`,
  )
  return row?.hash ?? null
}
