import type { FamilyCommerceAuthorityResult } from '@sistemazero/core/family-identity'

export type FamilyCheckoutScope = Extract<FamilyCommerceAuthorityResult, { op: 'checkout_scope' }>
export type FamilySelectionScope = Extract<FamilyCommerceAuthorityResult, { op: 'selection_scope' }>
export type AdultCommunityScope = Extract<
  FamilyCommerceAuthorityResult,
  { op: 'adult_community_scope' }
>
export interface AdultCommunityAuthority {
  adultCommunityScope(accountId: string): Promise<AdultCommunityScope>
}
export interface FamilyCommerceAuthorityReader {
  checkoutScope(accountId: string, familyId?: string): Promise<FamilyCheckoutScope>
  selectionScope(
    accountId: string,
    familyId: string,
    profileIds: readonly string[],
  ): Promise<FamilySelectionScope>
}
