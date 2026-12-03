import {
  type StaffRecipientDirectoryRequest,
  StaffRecipientDirectoryRequestSchema,
} from '@sistemazero/core/staff'
import type { StaffRecipientDirectoryRepository } from '../../domain/ports/staff-recipient-directory.port'

export class ReadStaffRecipientDirectoryService {
  constructor(private readonly repository: StaffRecipientDirectoryRepository) {}
  execute(input: StaffRecipientDirectoryRequest) {
    return this.repository.read(StaffRecipientDirectoryRequestSchema.parse(input))
  }
}
