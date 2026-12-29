import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import {
  type ConversationHistoryReconciliation,
  type ReconcileConversationHistory,
  ReconcileConversationHistorySchema,
} from '../../../domain/conversations/conversation-history-reconciliation'
import type { ConversationHistoryReconciliationReader } from '../../../domain/ports/conversation-history-reconciliation-reader.port'
import { withConversationHistoryAuthority } from './conversation-history-context'
import { reconcileConversationHistoryInTransaction } from './conversation-history-reconciliation'
import type { Database } from './db'

/** One bounded read-only snapshot. A successful report never activates consumers. */
export class DrizzleConversationHistoryReconciliationReader
  implements ConversationHistoryReconciliationReader
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(
    input: ResolvedStaffConversationAuthorization,
    queryInput: ReconcileConversationHistory,
  ): Promise<ConversationHistoryReconciliation> {
    const query = ReconcileConversationHistorySchema.parse(queryInput)
    return withConversationHistoryAuthority(
      this.db,
      input,
      this.clock,
      false,
      (tx, _authority, at) =>
        reconcileConversationHistoryInTransaction(tx, query, at, this.clock, 'snapshot'),
    )
  }
}
