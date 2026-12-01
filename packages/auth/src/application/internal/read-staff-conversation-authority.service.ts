import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import type { StaffConversationAuthorityRepository } from '../../domain/ports/staff-conversation-authority.port'

export class ReadStaffConversationAuthorityService {
  constructor(private readonly repository: StaffConversationAuthorityRepository) {}
  execute(input: StaffConversationRequest) {
    return this.repository.read(StaffConversationRequestSchema.parse(input))
  }
}
