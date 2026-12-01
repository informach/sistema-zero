import type { ProviderCharge } from '../../domain/ports/payment-gateway.port'
import {
  type CreatedChargeObservation,
  ProviderCreationEvidenceError,
  type ProviderCreationReader,
  ProviderFinancialReviewRequiredError,
  ProviderObservationExpiredError,
} from '../../domain/ports/provider-creation-observation'

export interface SettlementObservation {
  readonly proof: CreatedChargeObservation
  readonly readStartedAt: number
  readonly observedAt: Date
  /** Rechecks the original lease; waiting locally never starts a new one. */
  assertFresh(): void
}

export async function observeSettlementCharge(
  provider: ProviderCreationReader,
  input: { method: 'PIX' | 'BOLETO' | 'CREDIT_CARD'; id: string },
  clock: () => Date = () => new Date(Date.now()),
): Promise<SettlementObservation> {
  const started = clock().getTime()
  const checkTime = (checkedAt: number) => {
    const elapsed = checkedAt - started
    if (!Number.isFinite(started) || !Number.isFinite(elapsed) || elapsed < 0 || elapsed >= 15_000)
      throw new ProviderObservationExpiredError()
  }
  checkTime(started)
  const proof = await provider.observeCreatedCharge(input)
  const observedAt = new Date(clock())
  checkTime(observedAt.getTime())
  if (
    proof.providerPaymentId !== input.id ||
    proof.method !== input.method ||
    proof.currency !== 'BRL'
  )
    throw new ProviderCreationEvidenceError()
  return {
    proof,
    readStartedAt: started,
    observedAt,
    assertFresh: () => checkTime(clock().getTime()),
  }
}

export function settlementChargeFromObservation(proof: CreatedChargeObservation): ProviderCharge {
  if (proof.reviewReason) throw new ProviderFinancialReviewRequiredError(proof.reviewReason)
  if (proof.status === 'PAID' && (!proof.paidAt || !Number.isFinite(proof.paidAt.getTime())))
    throw new ProviderCreationEvidenceError()
  return {
    providerPaymentId: proof.providerPaymentId,
    ...(proof.method === 'PIX' ? { txid: proof.providerPaymentId } : {}),
    amountInCents: proof.amountInCents,
    status: proof.status,
    paidAt: proof.paidAt ?? undefined,
    failureReason: proof.failureReason,
  }
}

/** A new source cannot turn a missing payment instant into markPaid(undefined). */
export async function readSettlementCharge(
  provider: ProviderCreationReader,
  input: { method: 'PIX' | 'BOLETO' | 'CREDIT_CARD'; id: string },
): Promise<ProviderCharge> {
  return settlementChargeFromObservation((await observeSettlementCharge(provider, input)).proof)
}
