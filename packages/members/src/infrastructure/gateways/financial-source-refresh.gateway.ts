import {
  FINANCIAL_SOURCE_MAX_BYTES,
  type FinancialSourceRefreshRequest,
  FinancialSourceRefreshRequestSchema,
  verifyFinancialSourceObservation,
} from '@sistemazero/core/commerce'
import { FinancialSourceUnavailableError } from '../../domain/entitlement/financial-source.errors'
import type { FinancialSourceRefreshPort } from '../../domain/ports/financial-source-refresh.port'
import {
  FunnelFinancialTransport,
  type FunnelFinancialTransportOptions,
} from './funnel-financial-transport'

/** Uses Members' own HMAC; Funnel checks the real buyer before using its Payments credential. */
export class FinancialSourceRefreshGateway implements FinancialSourceRefreshPort {
  private readonly transport: FunnelFinancialTransport
  constructor(private readonly options: FunnelFinancialTransportOptions) {
    this.options = { ...options }
    this.transport = new FunnelFinancialTransport(options)
  }

  async refresh(
    input: FinancialSourceRefreshRequest,
    context: { expectedConsumerId: string; signal?: AbortSignal },
  ) {
    const parsed = FinancialSourceRefreshRequestSchema.safeParse(input),
      expectedConsumerId = context.expectedConsumerId,
      signal = context.signal
    if (
      !parsed.success ||
      !expectedConsumerId ||
      parsed.data.reference.consumerId !== expectedConsumerId
    )
      throw new FinancialSourceUnavailableError()
    try {
      const request = parsed.data
      const verified = await this.transport.request(
        '/funnel/internal/financial-source-refresh',
        request,
        FINANCIAL_SOURCE_MAX_BYTES + 4096,
        (raw) =>
          verifyFinancialSourceObservation(raw, {
            requested: request.reference,
            expectedConsumerId,
            clock: this.options.clock ?? (() => new Date()),
          }),
        signal,
      )
      signal?.throwIfAborted()
      if (verified.snapshot.facts.purchaseContract?.id !== request.contractId)
        throw new FinancialSourceUnavailableError()
      return verified
    } catch {
      throw new FinancialSourceUnavailableError()
    }
  }
}
