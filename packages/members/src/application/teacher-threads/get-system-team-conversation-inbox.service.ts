import { ForbiddenError } from '@sistemazero/core/http'
import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import { SystemTeamConversationInboxQuerySchema } from '../../domain/conversations/system-team-conversation-inbox'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'
import type { SystemTeamConversationInboxReader } from '../../domain/ports/system-team-conversation-inbox-reader.port'

/** Current own global team session; no institutional or historical-owner shortcut. */
export class GetSystemTeamConversationInboxService {
  constructor(
    private readonly authority: StaffConversationAuthority,
    private readonly reader: SystemTeamConversationInboxReader,
    private readonly clock: () => Date,
  ) {}
  async execute(actor: StaffConversationRequest['actor'], input: unknown) {
    const query = SystemTeamConversationInboxQuerySchema.parse(input),
      request = StaffConversationRequestSchema.parse({ actor, action: 'read' }),
      proof = await this.authority.read(request)
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== request.action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state !== 'resolved')
      throw new ForbiddenError('Esta caixa exige autorização atual da equipe.')
    const current = captureStaffConversationWindow(proof, 'read', this.clock),
      result = await this.reader.read(current.authorization, query)
    current.assertCurrent()
    return result
  }
}
