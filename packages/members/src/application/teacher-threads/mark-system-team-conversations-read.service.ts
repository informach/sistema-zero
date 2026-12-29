import { ForbiddenError } from '@sistemazero/core/http'
import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import { MarkSystemTeamConversationsReadSchema } from '../../domain/conversations/system-team-conversation-read'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'
import type { SystemTeamConversationReadRepository } from '../../domain/ports/system-team-conversation-read-repository.port'

export class MarkSystemTeamConversationsReadService {
  constructor(
    private readonly authority: StaffConversationAuthority,
    private readonly repository: SystemTeamConversationReadRepository,
    private readonly clock: () => Date,
  ) {}
  async execute(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = MarkSystemTeamConversationsReadSchema.parse(input),
      request = StaffConversationRequestSchema.parse({ actor, action: 'read' }),
      proof = await this.authority.read(request)
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== request.action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state !== 'resolved')
      throw new ForbiddenError('Esta leitura exige autorização atual da equipe.')
    const current = captureStaffConversationWindow(proof, 'read', this.clock),
      result = await this.repository.mark(current.authorization, command)
    current.assertCurrent()
    return result
  }
}
