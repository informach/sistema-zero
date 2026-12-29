import type {
  StaffAccessRightsAuthorization,
  StaffAccessRightsRequest,
} from '@sistemazero/core/staff'
export interface StaffAccessRightsAuthorityRepository {
  read(request: StaffAccessRightsRequest): Promise<StaffAccessRightsAuthorization>
}
