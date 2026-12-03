import { ForbiddenError } from '@sistemazero/core/http'
import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import { ReconcileConversationHistorySchema } from '../../domain/conversations/conversation-history-reconciliation'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import type { ConversationHistoryReconciliationReader } from '../../domain/ports/conversation-history-reconciliation-reader.port'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'

/** Prepared private diagnostic, not a cutover command. */
export class ReconcileConversationHistoryService {
  constructor(
    private readonly authority: StaffConversationAuthority,
    private readonly reader: ConversationHistoryReconciliationReader,
    private readonly clock: () => Date,
  ) {}
  async execute(actor: StaffConversationRequest['actor'], input: unknown) {
    const query = ReconcileConversationHistorySchema.parse(input),
      request = StaffConversationRequestSchema.parse({ actor, action: 'manage' }),
      proof = await this.authority.read(request)
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== request.action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state !== 'resolved')
      throw new ForbiddenError('Esta conferência exige autorização administrativa atual.')
    const current = captureStaffConversationWindow(proof, 'manage', this.clock),
      result = await this.reader.read(current.authorization, query)
    current.assertCurrent()
    return result
  }
}
