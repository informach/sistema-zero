import type {
  GuardianAuthorizationDecision,
  GuardianAuthorizationRequest,
} from '@sistemazero/core/family-identity'

export const GUARDIAN_AUTHORIZATION_BATCH_MAX = 50

export interface GuardianAuthorizationRepository {
  /** One snapshot, one actor and permission. Absence cannot fall back to per-profile reads. */
  authorizeBatch?(
    requests: readonly GuardianAuthorizationRequest[],
    now: Date,
  ): Promise<GuardianAuthorizationDecision[]>
  authorize(
    request: GuardianAuthorizationRequest,
    now: Date,
  ): Promise<GuardianAuthorizationDecision>
}
