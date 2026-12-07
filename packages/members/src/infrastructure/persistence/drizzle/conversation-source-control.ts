import { eq, sql } from 'drizzle-orm'
import {
  CONVERSATION_SOURCE,
  ConversationSourceConflictError,
  ConversationSourceUnavailableError,
  legacyConversationPurgeRefused,
} from '../../../domain/conversations/conversation-source-control'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import type { Database } from './db'
import { conversationSourceControls } from './schema'
import { sqlFailureMatches } from './transient-sql-failure'

// Must match the formal custom migration's source trigger key.
const KEY = `conversation-source:${CONVERSATION_SOURCE}`
export async function lockConversationSource(
  tx: ConversationHistoryTransaction,
  exclusive: boolean,
) {
  await tx.execute(
    exclusive
      ? sql`select pg_advisory_xact_lock(hashtextextended(${KEY},0))`
      : sql`select pg_advisory_xact_lock_shared(hashtextextended(${KEY},0))`,
  )
}
export async function readConversationSourceControl(tx: ConversationHistoryTransaction) {
  const [state] = await tx
    .select()
    .from(conversationSourceControls)
    .where(eq(conversationSourceControls.source, CONVERSATION_SOURCE))
    .for('share')
  if (!state) throw new ConversationSourceUnavailableError()
  return state
}

/** Runtime-only gate, retained through the effect; imports have their separate frozen-purpose gate. */
export async function assertCanonicalConversationSource(tx: ConversationHistoryTransaction) {
  await lockConversationSource(tx, false)
  const [state] = await tx
    .select()
    .from(conversationSourceControls)
    .where(eq(conversationSourceControls.source, CONVERSATION_SOURCE))
  if (!state || state.mode !== 'canonical' || state.version < 2 || state.operationId === null)
    throw new ConversationSourceUnavailableError()
  return state
}
/** Importer acquires accounts first, then this source lock, and retains it until commit. */
export async function lockFrozenConversationSource(
  tx: ConversationHistoryTransaction,
  expectedVersion: number,
) {
  await lockConversationSource(tx, false)
  const state = await readConversationSourceControl(tx)
  if (state.mode !== 'frozen' || state.version !== expectedVersion || !state.operationId)
    throw new ConversationSourceConflictError()
  return state
}
/**
 * Lote V3b, só leitura e sem trava: a recusa que o gatilho da fonte de recados daria ao DELETE de
 * `teacher_threads` da purga legada (o mesmo `ConversationSourceUnavailableError`, 503).
 */
export async function assertLegacyConversationPurgeAllowed(tx: Pick<Database, 'select'>) {
  const [state] = await tx
    .select({ mode: conversationSourceControls.mode })
    .from(conversationSourceControls)
    .where(eq(conversationSourceControls.source, CONVERSATION_SOURCE))
  if (legacyConversationPurgeRefused(state?.mode ?? null))
    throw new ConversationSourceUnavailableError()
}
export function rethrowConversationSourceFailure(cause: unknown): void {
  if (sqlFailureMatches(cause, ['PZ001', 'PZ002', '40001']))
    throw new ConversationSourceUnavailableError()
}
/** SQL trigger is authoritative, including direct SQL and FK side effects. */
export async function withLegacyConversationMutation<T>(
  db: Database,
  work: (tx: ConversationHistoryTransaction) => Promise<T>,
): Promise<T> {
  try {
    return await db.transaction(work)
  } catch (cause) {
    rethrowConversationSourceFailure(cause)
    throw cause
  }
}
