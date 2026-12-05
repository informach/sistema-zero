import type { AccessIdentityRequest, AccessIdentityScope } from '@sistemazero/core/access-rights'
import type { ProfileCommercialOrigin } from '@sistemazero/core/profile-admission'

export interface AccessIdentityRepository {
  scope(request: AccessIdentityRequest, now: Date): Promise<AccessIdentityScope>
  commercialProfile?(profileId: string, now: Date): Promise<ProfileCommercialOrigin>
}
