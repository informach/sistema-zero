import {
  FinancialSourceRecoveryRequestSchema,
  type FinancialSourceRecoveryResult,
  FinancialSourceRecoveryResultSchema,
  verifyFinancialSourceObservation,
} from '@sistemazero/core/commerce'
import type { GatewayClient } from '../lib/gateway-client'
import type { AcceptedPurchasesPort, StoredAcceptedPurchase } from './accepted-purchase'
import { purchasedOfferFingerprint } from './purchased-offer-snapshot'

export class AcceptedPurchaseFinancialRecoveryError extends Error {
  constructor(readonly status: 400 | 403 | 409 | 502 | 503) {
    super('Não foi possível recuperar o contrato financeiro original.')
  }
}

/** Read-only recovery. No Auth, Catalog, buyer creation, source binding or delivery acknowledgement. */
export function makeAcceptedPurchaseFinancialRecovery(deps: {
  repo: Pick<AcceptedPurchasesPort, 'acceptedPurchase'>
  gateway: Pick<GatewayClient, 'observeFinancialSource'>
  expectedConsumerId: string
  clock?: () => Date
}) {
  const { repo, gateway, expectedConsumerId } = deps
  const clock = deps.clock ?? (() => new Date())
  return async (
    input: unknown,
    options?: { signal?: AbortSignal },
  ): Promise<FinancialSourceRecoveryResult> => {
    const signal = options?.signal
    const ensureActive = () => {
      if (signal?.aborted) throw new AcceptedPurchaseFinancialRecoveryError(503)
    }
    ensureActive()
    const parsed = FinancialSourceRecoveryRequestSchema.safeParse(input)
    if (!parsed.success) throw new AcceptedPurchaseFinancialRecoveryError(400)
    if (!expectedConsumerId) throw new AcceptedPurchaseFinancialRecoveryError(503)
    const { reference } = parsed.data
    if (reference.consumerId !== expectedConsumerId)
      throw new AcceptedPurchaseFinancialRecoveryError(403)
    const response = await gateway.observeFinancialSource(reference, { signal })
    ensureActive()
    if (response.status !== 200) throw new AcceptedPurchaseFinancialRecoveryError(503)
    let observation: Awaited<ReturnType<typeof verifyFinancialSourceObservation>>
    try {
      observation = await verifyFinancialSourceObservation(response.body, {
        requested: reference,
        expectedConsumerId,
        clock,
      })
    } catch {
      throw new AcceptedPurchaseFinancialRecoveryError(502)
    }
    ensureActive()
    // Unavailable captures are still current negative/review knowledge. Recovering the
    // commercial owner must let Members persist that knowledge, never retain an old grant
    // merely because the latest money state cannot authorize a new one.
    const original = observation.snapshot.facts.purchaseContract,
      current = observation.reference
    const finish = async (result: unknown) => {
      try {
        await verifyFinancialSourceObservation(observation, {
          requested: reference,
          expectedConsumerId,
          clock,
        })
      } catch {
        throw new AcceptedPurchaseFinancialRecoveryError(503)
      }
      ensureActive()
      return FinancialSourceRecoveryResultSchema.parse(result)
    }
    const pending = (status: 'original-required' | 'source-binding-required' | 'buyer-required') =>
      finish({ version: 1, status, reference: current })
    if (!original) return pending('original-required')
    const first = await repo.acceptedPurchase(original.id)
    ensureActive()
    if (!first) return pending('original-required')

    async function qualify(stored: StoredAcceptedPurchase) {
      if (
        !original ||
        stored.id !== original.id ||
        (await purchasedOfferFingerprint(stored.context.offerSnapshot)) !== original.hash ||
        stored.context.offerSnapshot.billingIntervalMonths !==
          observation.snapshot.facts.billingIntervalMonths ||
        (stored.kind === 'subscription') !== (current.source.kind === 'subscription') ||
        (stored.subscriptionId !== null &&
          stored.subscriptionId !==
            (current.source.kind === 'subscription' ? current.source.id : null)) ||
        (current.source.kind === 'payment' &&
          stored.paymentId !== null &&
          stored.paymentId !== current.source.id) ||
        (current.source.kind === 'subscription' &&
          stored.paymentId !== null &&
          observation.snapshot.facts.initialPaymentId !== undefined &&
          stored.paymentId !== observation.snapshot.facts.initialPaymentId) ||
        (stored.buyer &&
          stored.context.buyerAccountId !== undefined &&
          stored.context.buyerAccountId !== stored.buyer.accountId)
      )
        throw new AcceptedPurchaseFinancialRecoveryError(409)
    }
    await qualify(first)
    ensureActive()
    const stored = await repo.acceptedPurchase(original.id)
    ensureActive()
    if (!stored) return pending('original-required')
    if (
      stored.contextHash !== first.contextHash ||
      (first.buyer && stored.buyer?.accountId !== first.buyer.accountId)
    )
      throw new AcceptedPurchaseFinancialRecoveryError(409)
    await qualify(stored)
    if (
      !stored.paymentId ||
      (current.source.kind === 'subscription' &&
        (!stored.subscriptionId || observation.snapshot.facts.initialPaymentId === undefined))
    )
      return pending('source-binding-required')
    if (!stored.buyer) return pending('buyer-required')
    return finish({
      version: 1,
      status: 'resolved',
      accountId: stored.buyer.accountId,
      receipt: {
        version: 1,
        contractId: stored.id,
        initialPaymentId: stored.paymentId,
        reference: current,
        commercial: stored.context.offerSnapshot,
      },
    })
  }
}
