import type {
  StaffConversationAuthorization,
  StaffConversationRequest,
} from '@sistemazero/core/staff'

export interface StaffConversationAuthorityRepository {
  read(request: StaffConversationRequest): Promise<StaffConversationAuthorization>
}
