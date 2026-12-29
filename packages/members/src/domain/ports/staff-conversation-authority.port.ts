import type {
  StaffConversationAuthorization,
  StaffConversationRequest,
} from '@sistemazero/core/staff'

export interface StaffConversationAuthority {
  read(request: StaffConversationRequest): Promise<StaffConversationAuthorization>
}
