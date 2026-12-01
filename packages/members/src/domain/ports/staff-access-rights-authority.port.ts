import type {
  StaffAccessRightsAuthorization,
  StaffAccessRightsRequest,
} from '@sistemazero/core/staff'

export interface StaffAccessRightsAuthority {
  read(request: StaffAccessRightsRequest): Promise<StaffAccessRightsAuthorization>
}
