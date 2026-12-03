import type {
  GuardianAuthorizationDecision,
  GuardianAuthorizationRequest,
} from '@sistemazero/core/family-identity'

/** Sessão e guarda atuais são propriedade do Auth, não da matrícula nem de parent_controls. */
export interface GuardianAuthorizationAuthority {
  authorize(request: GuardianAuthorizationRequest): Promise<GuardianAuthorizationDecision>
}
