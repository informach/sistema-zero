import {
  type TeamOperationAuthorityRequest,
  TeamOperationAuthorityRequestSchema,
} from '@sistemazero/core/team-operations/authority'
import type { TeamOperationAuthorityRepository } from '../../domain/ports/team-operation-authority.port'
export class ReadTeamOperationAuthorityService {
  constructor(private readonly repository: TeamOperationAuthorityRepository) {}
  execute(input: TeamOperationAuthorityRequest) {
    return this.repository.read(TeamOperationAuthorityRequestSchema.parse(input))
  }
}
