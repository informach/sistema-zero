import type {
  GuardianAuthorizationDecision,
  GuardianAuthorizationRequest,
} from '@sistemazero/core/family-identity'

export interface GuardianAuthorizationRepository {
  authorize(
    request: GuardianAuthorizationRequest,
    now: Date,
  ): Promise<GuardianAuthorizationDecision>
}
