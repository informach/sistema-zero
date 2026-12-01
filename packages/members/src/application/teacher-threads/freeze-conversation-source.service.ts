import { ForbiddenError } from '@sistemazero/core/http'
import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import { FreezeConversationSourceSchema } from '../../domain/conversations/conversation-source-control'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import type { ConversationSourceControlRepository } from '../../domain/ports/conversation-source-control-repository.port'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'

/** Prepared administrative operation. No browser authority and no public route/DI. */
export class FreezeConversationSourceService {
  constructor(
    private readonly authority: StaffConversationAuthority,
    private readonly repository: ConversationSourceControlRepository,
    private readonly clock: () => Date,
  ) {}
  async execute(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = FreezeConversationSourceSchema.parse(input),
      request = StaffConversationRequestSchema.parse({ actor, action: 'manage' }),
      proof = await this.authority.read(request)
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== request.action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state !== 'resolved')
      throw new ForbiddenError('Esta operação exige autorização administrativa atual.')
    const current = captureStaffConversationWindow(proof, 'manage', this.clock),
      result = await this.repository.freeze(current.authorization, command)
    current.assertCurrent()
    return result
  }
}
