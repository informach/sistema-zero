import type {
  TeamOperationAuthority,
  TeamOperationAuthorityRequest,
} from '@sistemazero/core/team-operations/authority'
export interface TeamAuthorityPort {
  read(
    request: TeamOperationAuthorityRequest,
    window: { deadline: number; clock: () => Date },
  ): Promise<TeamOperationAuthority>
}
