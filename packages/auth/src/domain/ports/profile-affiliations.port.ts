import type {
  ProfileAffiliationsRequest,
  ProfileAffiliationsSnapshot,
} from '@sistemazero/core/support-routing'

export interface ProfileAffiliationsRepository {
  read(request: ProfileAffiliationsRequest): Promise<ProfileAffiliationsSnapshot>
}
