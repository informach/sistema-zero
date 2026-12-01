import type {
  StaffRecipientDirectory,
  StaffRecipientDirectoryRequest,
} from '@sistemazero/core/staff'

export interface StaffRecipientDirectorySource {
  read(request: StaffRecipientDirectoryRequest): Promise<StaffRecipientDirectory>
}
