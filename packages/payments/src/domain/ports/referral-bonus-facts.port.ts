import type {
  ReferralBonusFactsRequest,
  ReferralBonusFactsResponse,
} from '@sistemazero/core/commerce/family-refund-attribution'
export interface ReferralBonusFactsReader {
  read(input: ReferralBonusFactsRequest): Promise<ReferralBonusFactsResponse>
}
