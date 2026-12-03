import {
  type StaffAccessRightsRequest,
  StaffAccessRightsRequestSchema,
} from '@sistemazero/core/staff'
import type { StaffAccessRightsAuthorityRepository } from '../../domain/ports/staff-access-rights-authority.port'

export class ReadStaffAccessRightsAuthorityService {
  constructor(private readonly repository: StaffAccessRightsAuthorityRepository) {}
  execute(input: StaffAccessRightsRequest) {
    return this.repository.read(StaffAccessRightsRequestSchema.parse(input))
  }
}
