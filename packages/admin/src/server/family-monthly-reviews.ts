import 'server-only'
import type {
  FamilyRiderReviewEndRequest,
  FamilyRiderReviewPageRequest,
  FamilyRiderReviewRetryRequest,
  RecurringAmountReviewDetail,
  RecurringAmountReviewListQuery,
  RecurringAmountTeamResolutionRequest,
} from '@sistemazero/core/commerce/family-order'
import {
  FamilyRiderReviewListSchema,
  FamilyRiderReviewOutcomeSchema,
  RecurringAmountReviewListQuerySchema,
  RecurringAmountReviewListSchema,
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

export async function getRecurringAmountReviews(
  query: RecurringAmountReviewListQuery,
  signal?: AbortSignal,
) {
  const parsedQuery = RecurringAmountReviewListQuerySchema.parse(query)
  const search = new URLSearchParams({
    limit: String(parsedQuery.limit),
    ...(parsedQuery.cursor ? { cursor: parsedQuery.cursor } : {}),
  })
  const result = await gatewayFetch<unknown>(`${payments}?${search}`, { signal })
  if (result.status !== 200) return result
  const parsed = RecurringAmountReviewListSchema.safeParse(result.body)
  return parsed.success ? { ...result, body: parsed.data } : unavailable()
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
const unavailable = () => ({
  status: 503,
  body: {
    error: {
      code: 'RIDER_REVIEW_UNAVAILABLE',
      message: 'Não foi possível conferir a resposta da mensalidade.',
    },
  },
})
export async function getFamilyRiderReviews(
  page: FamilyRiderReviewPageRequest,
  signal?: AbortSignal,
) {
  const result = await gatewayFetch<unknown>(`${riders}/rider-reviews`, {
    method: 'POST',
    body: page,
    signal,
  })
  if (result.status !== 200) return result
  const parsed = FamilyRiderReviewListSchema.safeParse(result.body)
  return parsed.success ? { ...result, body: parsed.data } : unavailable()
}
export async function retryFamilyRiderReview(
  body: FamilyRiderReviewRetryRequest,
  signal?: AbortSignal,
) {
  const result = await gatewayFetch<unknown>(`${riders}/rider-review-retry`, {
    method: 'POST',
    body,
    signal,
    timeoutMs: 40_000,
  })
  if (result.status !== 200) return result
  const parsed = FamilyRiderReviewOutcomeSchema.safeParse(result.body)
  return parsed.success &&
    parsed.data.orderId === body.orderId &&
    parsed.data.componentId === body.componentId
    ? { ...result, body: parsed.data }
    : unavailable()
}
export async function endFamilyRiderReview(
  body: FamilyRiderReviewEndRequest,
  signal?: AbortSignal,
) {
  const result = await gatewayFetch<unknown>(`${riders}/rider-review-end`, {
    method: 'POST',
    body,
    signal,
  })
  if (result.status !== 200) return result
  const parsed = FamilyRiderReviewOutcomeSchema.safeParse(result.body)
  return parsed.success &&
    parsed.data.orderId === body.orderId &&
    parsed.data.componentId === body.componentId
    ? { ...result, body: parsed.data }
    : unavailable()
}
