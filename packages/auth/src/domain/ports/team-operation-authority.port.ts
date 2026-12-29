import type {
  TeamOperationAuthority,
  TeamOperationAuthorityRequest,
} from '@sistemazero/core/team-operations/authority'
export interface TeamOperationAuthorityRepository {
  read(request: TeamOperationAuthorityRequest): Promise<TeamOperationAuthority>
}
