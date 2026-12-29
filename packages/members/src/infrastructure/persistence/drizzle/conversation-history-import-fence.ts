import { sql } from 'drizzle-orm'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import { conversationHistoryImports, learningConversations, teacherThreads } from './schema'

/** Preparation-only global migration fence. Remove only at the qualified joint cutover. */
export async function assertConversationHistoryImported(tx: ConversationHistoryTransaction) {
  const [pending] = await tx.execute<{ present: boolean }>(sql`select exists(
    select 1 from ${teacherThreads} legacy where not exists(
      select 1 from ${conversationHistoryImports} i join ${learningConversations} c on c.id=i.conversation_id
      where i.conversation_id=legacy.id and i.source_user_id=legacy.user_id and i.audience=legacy.audience
        and c.subject_kind=i.subject_kind and c.subject_id=i.source_user_id and c.audience=i.audience
        and c.creator_account_snapshot_id=i.creator_account_snapshot_id and c.scope_key=i.scope_key
    )) as present`)
  if (pending?.present) throw new LearningSubjectClassificationRequiredError()
}
