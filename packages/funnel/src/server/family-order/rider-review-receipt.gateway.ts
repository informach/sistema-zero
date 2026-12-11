import {
  type RecurringAmountCommand,
  RecurringAmountCommandSchema,
  type RecurringAmountLookupView,
  RecurringAmountLookupViewSchema,
} from '@sistemazero/core/commerce/family-order'
import type { GatewayClient } from '../../lib/gateway-client'
import type { CurrentFamilyOperationsAuthority } from './family-operations-authority'
import { OrderDependencyUnavailableError } from './ports'

export interface RiderReviewReceiptSource {
  read(
    subscriptionId: string,
    command: RecurringAmountCommand,
    remainingMs: number,
  ): Promise<unknown>
}
export function readRiderReviewReceipt(
  source: RiderReviewReceiptSource,
  subscriptionId: string,
  input: RecurringAmountCommand,
  authority: CurrentFamilyOperationsAuthority,
): Promise<RecurringAmountLookupView> {
  const command = RecurringAmountCommandSchema.parse(input)
  return authority.observe(async (remainingMs) => {
    const raw = await source.read(subscriptionId, command, remainingMs)
    const parsed = RecurringAmountLookupViewSchema.safeParse(raw)
    if (
      !parsed.success ||
      JSON.stringify(parsed.data.request) !== JSON.stringify({ subscriptionId, command })
    )
      throw new OrderDependencyUnavailableError(
        'payments',
        'O desfecho original da mensalidade não pôde ser conferido.',
      )
    return parsed.data
  })
}
/** Consulta somente leitura. Ausência/incerteza NÃO autoriza encerrar nem despacha mudança. */
export function gatewayRiderReviewReceipts(gateway: GatewayClient): RiderReviewReceiptSource {
  return {
    read: async (subscriptionId, input, remainingMs) => {
      const command = RecurringAmountCommandSchema.parse(input)
      const result = await gateway.postSigned(
        `/payments/subscriptions/${encodeURIComponent(subscriptionId)}/recurring-amount/receipt`,
        command,
        undefined,
        { timeoutMs: remainingMs, signal: AbortSignal.timeout(remainingMs), redirect: 'error' },
      )
      if (result.status !== 200)
        throw new OrderDependencyUnavailableError(
          'payments',
          'O desfecho original da mensalidade não pôde ser conferido.',
        )
      return result.body
    },
  }
}
