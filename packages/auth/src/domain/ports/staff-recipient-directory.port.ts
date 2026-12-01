import type {
  StaffRecipientDirectory,
  StaffRecipientDirectoryRequest,
} from '@sistemazero/core/staff'

export interface StaffRecipientDirectoryRepository {
  read(request: StaffRecipientDirectoryRequest): Promise<StaffRecipientDirectory>
}
