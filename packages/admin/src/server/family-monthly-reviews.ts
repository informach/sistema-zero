import 'server-only'
import type {
  FamilyRiderReviewEndRequest,
  FamilyRiderReviewList,
  FamilyRiderReviewOutcome,
  FamilyRiderReviewRetryRequest,
  RecurringAmountReviewDetail,
  RecurringAmountReviewList,
  RecurringAmountTeamResolutionRequest,
} from '@sistemazero/core/commerce/family-order'
import { gatewayFetch } from './gateway'

/**
 * A mensalidade da família em conferência (proposta Família): as duas filas da equipe. No
 * Payments, a mudança de valor que a Efí não confirmou sozinha (a equipe lê a Efí e fecha com o
 * valor que ela cobra); no funil, a criança extra que ficou em conferência (a equipe confere de
 * novo pela mesma chave ou encerra a que nunca entrou na mensalidade).
 */
const payments = '/payments/admin/recurring-amount-review'
const riders = '/funnel/internal/family-rider-reviews'

export function getRecurringAmountReviews(signal?: AbortSignal) {
  return gatewayFetch<RecurringAmountReviewList>(payments, { signal })
}
export function getRecurringAmountReview(id: string, signal?: AbortSignal) {
  return gatewayFetch<RecurringAmountReviewDetail>(`${payments}/${encodeURIComponent(id)}`, {
    signal,
  })
}
export function resolveRecurringAmountReview(
  id: string,
  body: RecurringAmountTeamResolutionRequest,
  signal?: AbortSignal,
) {
  return gatewayFetch<RecurringAmountReviewDetail>(
    `${payments}/${encodeURIComponent(id)}/resolve`,
    { method: 'POST', body, signal, timeoutMs: 40_000 },
  )
}
export function getFamilyRiderReviews(signal?: AbortSignal) {
  return gatewayFetch<FamilyRiderReviewList>(`${riders}/rider-reviews`, {
    method: 'POST',
    body: {},
    signal,
  })
}
export function retryFamilyRiderReview(body: FamilyRiderReviewRetryRequest, signal?: AbortSignal) {
  return gatewayFetch<FamilyRiderReviewOutcome>(`${riders}/rider-review-retry`, {
    method: 'POST',
    body,
    signal,
    timeoutMs: 40_000,
  })
}
export function endFamilyRiderReview(body: FamilyRiderReviewEndRequest, signal?: AbortSignal) {
  return gatewayFetch<FamilyRiderReviewOutcome>(`${riders}/rider-review-end`, {
    method: 'POST',
    body,
    signal,
  })
}
