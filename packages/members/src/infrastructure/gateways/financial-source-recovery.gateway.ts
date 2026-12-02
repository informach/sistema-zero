import {
  FINANCIAL_SOURCE_RECOVERY_MAX_BYTES,
  type FinancialSourceRecoveryRequest,
  FinancialSourceRecoveryRequestSchema,
  readFinancialSourceRecoveryResult,
} from '@sistemazero/core/commerce'
import { FinancialSourceUnavailableError } from '../../domain/entitlement/financial-source.errors'
import type { FinancialSourceRecoveryPort } from '../../domain/ports/financial-source-recovery.port'
import {
  FunnelFinancialTransport,
  type FunnelFinancialTransportOptions,
} from './funnel-financial-transport'

export class FinancialSourceRecoveryGateway implements FinancialSourceRecoveryPort {
  private readonly transport: FunnelFinancialTransport
  constructor(options: FunnelFinancialTransportOptions) {
    this.transport = new FunnelFinancialTransport(options)
  }

  async recover(
    input: FinancialSourceRecoveryRequest,
    context: { expectedConsumerId: string; signal?: AbortSignal },
  ) {
    const request = FinancialSourceRecoveryRequestSchema.safeParse(input),
      consumerId = context.expectedConsumerId,
      signal = context.signal
    if (!request.success || !consumerId || request.data.reference.consumerId !== consumerId)
      throw new FinancialSourceUnavailableError()
    try {
      const result = await this.transport.request(
        '/funnel/internal/financial-source-recovery',
        request.data,
        FINANCIAL_SOURCE_RECOVERY_MAX_BYTES,
        (raw) => readFinancialSourceRecoveryResult(raw, request.data, consumerId),
        signal,
      )
      signal?.throwIfAborted()
      return result
    } catch {
      throw new FinancialSourceUnavailableError()
    }
  }
}
