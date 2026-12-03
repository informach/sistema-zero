import type {
  FamilyAuthorityDecision,
  FamilyAuthorityRequest,
} from '@sistemazero/core/family-identity'

/** D2: Auth atesta a gestão/cobrança familiar atual do adulto (sessão parental própria). */
export interface FamilyAuthority {
  authorize(request: FamilyAuthorityRequest): Promise<FamilyAuthorityDecision>
}
