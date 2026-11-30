import type { AccessIdentityRequest, AccessIdentityScope } from '@sistemazero/core/access-rights'

export interface AccessIdentityRepository {
  scope(request: AccessIdentityRequest, now: Date): Promise<AccessIdentityScope>
}
