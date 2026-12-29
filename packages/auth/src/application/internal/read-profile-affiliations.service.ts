import {
  type ProfileAffiliationsRequest,
  ProfileAffiliationsRequestSchema,
} from '@sistemazero/core/support-routing'
import type { ProfileAffiliationsRepository } from '../../domain/ports/profile-affiliations.port'

export class ReadProfileAffiliationsService {
  constructor(private readonly repository: ProfileAffiliationsRepository) {}
  execute(input: ProfileAffiliationsRequest) {
    return this.repository.read(ProfileAffiliationsRequestSchema.parse(input))
  }
}
