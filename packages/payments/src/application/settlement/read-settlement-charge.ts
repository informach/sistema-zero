import type { ProviderCharge } from '../../domain/ports/payment-gateway.port'
import {
  ProviderCreationEvidenceError,
  type ProviderCreationReader,
  ProviderFinancialReviewRequiredError,
  ProviderObservationExpiredError,
} from '../../domain/ports/provider-creation-observation'

/** A new source cannot turn a missing payment instant into markPaid(undefined). */
export async function readSettlementCharge(
  provider: ProviderCreationReader,
  input: { method: 'PIX' | 'BOLETO' | 'CREDIT_CARD'; id: string },
): Promise<ProviderCharge> {
  const started = Date.now()
  const proof = await provider.observeCreatedCharge(input)
  const elapsed = Date.now() - started
  if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= 15_000)
    throw new ProviderObservationExpiredError()
  if (
    proof.providerPaymentId !== input.id ||
    proof.method !== input.method ||
    proof.currency !== 'BRL'
  )
    throw new ProviderCreationEvidenceError()
  if (proof.reviewReason) throw new ProviderFinancialReviewRequiredError(proof.reviewReason)
  if (proof.status === 'PAID' && (!proof.paidAt || !Number.isFinite(proof.paidAt.getTime())))
    throw new ProviderCreationEvidenceError()
  return {
    providerPaymentId: proof.providerPaymentId,
    ...(input.method === 'PIX' ? { txid: input.id } : {}),
    amountInCents: proof.amountInCents,
    status: proof.status,
    paidAt: proof.paidAt ?? undefined,
    failureReason: proof.failureReason,
  }
}
