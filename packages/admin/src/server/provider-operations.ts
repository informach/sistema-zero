import 'server-only'
import {
  type ProviderNotificationRecheck,
  ProviderNotificationRecheckReceiptSchema,
  ProviderOperationsPageSchema,
  type ProviderOperationsQuery,
} from '@sistemazero/core/billing'
import { gatewayFetch } from './gateway'

const base = '/payments/admin/creation-review'
const invalid = () => ({
  status: 502,
  body: {
    error: {
      code: 'UPSTREAM_ERROR',
      message: 'Não foi possível confirmar a resposta das conferências.',
    },
  },
})

export async function getProviderOperations(query: ProviderOperationsQuery, signal?: AbortSignal) {
  const response = await gatewayFetch<unknown>(base, { query, signal })
  if (response.status >= 400) return response
  const parsed = ProviderOperationsPageSchema.safeParse(response.body)
  if (
    response.status !== 200 ||
    !parsed.success ||
    parsed.data.items.some((item) =>
      query.kind === 'CREATION' ? item.kind === 'NOTIFICATION' : item.kind !== 'NOTIFICATION',
    ) ||
    parsed.data.limit !== query.limit ||
    parsed.data.offset !== query.offset
  )
    return invalid()
  return { status: 200, body: parsed.data }
}
export async function recheckProviderNotification(
  id: string,
  body: ProviderNotificationRecheck,
  signal?: AbortSignal,
) {
  const response = await gatewayFetch<unknown>(
    `${base}/notifications/${encodeURIComponent(id)}/recheck`,
    { method: 'POST', body, signal },
  )
  if (response.status >= 400) return response
  const parsed = ProviderNotificationRecheckReceiptSchema.safeParse(response.body)
  if (
    response.status !== 200 ||
    !parsed.success ||
    parsed.data.receiptId !== id ||
    parsed.data.requestedVersion !== (BigInt(body.expectedVersion) + 1n).toString()
  )
    return invalid()
  return { status: 200, body: parsed.data }
}
