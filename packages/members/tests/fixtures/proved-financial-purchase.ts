import { randomUUID } from 'node:crypto'
import {
  type FinancialSourceObservation,
  PurchaseFulfillmentSnapshotSchema,
} from '@sistemazero/core/commerce'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import {
  type GrantEntitlementCommand,
  GrantEntitlementService,
  resolvePurchasedAccessPolicy,
} from '../../src/application/grant-entitlement/grant-entitlement.service'
import { capturePurchaseContract } from '../../src/domain/entitlement/purchase-contract'
import type { CatalogGateway } from '../../src/domain/ports/catalog-gateway.port'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleFinancialSourceUnitOfWork } from '../../src/infrastructure/persistence/drizzle/financial-source.transaction'
import { DrizzleGrantEntitlementUnitOfWork } from '../../src/infrastructure/persistence/drizzle/grant-entitlement.transaction'
import { DrizzlePurchaseContractRepository } from '../../src/infrastructure/persistence/drizzle/purchase-contract.repository'

/** Controlled upstream money boundary for repository tests. Inputs are original purchase commands
 * and catalog fulfillment, never existing mutable entitlement rows. The real UoW verifies the
 * observation/hash and writes contracts, originals, audit, heads and sealed periods atomically.
 * Actual Payments/ledger integration is exercised separately by financial-source-inbox.test.ts. */
export async function grantProvedFinancialFixture(
  db: Database,
  input: GrantEntitlementCommand,
  catalog: CatalogGateway,
  options: {
    canceledAt?: Date
    /** Controlled processing clock for historical SQL proofs; real callers use wall time. */
    asOf?: Date
    additionalCaptures?: FinancialSourceObservation['snapshot']['facts']['captures']
  } = {},
) {
  const offer =
    input.purchaseFulfillment === undefined
      ? await catalog.resolveOfferEntitlements(input.offerRef)
      : null
  if (!offer && input.purchaseFulfillment === undefined)
    throw new Error('Fixture purchase has no original offer')
  const fulfillment = PurchaseFulfillmentSnapshotSchema.parse(
    input.purchaseFulfillment ??
      (offer
        ? {
            version: 1,
            offerId: offer.offerId,
            offerSlug: offer.offerSlug,
            advertisedAccessDays: offer.advertisedAccessDays ?? null,
            items: offer.items,
            ...(input.stackOnActiveSameOffer !== undefined
              ? { stackOnActiveSameOffer: input.stackOnActiveSameOffer }
              : {}),
          }
        : null),
  )
  const source = input.subscription
    ? { kind: 'subscription' as const, id: input.subscription.subscriptionId }
    : { kind: 'payment' as const, id: input.paymentId }
  const accessPolicy = resolvePurchasedAccessPolicy(input)
  const period = input.subscription?.intervalMonths
    ? {
        startsAt: input.grantedAt.toISOString(),
        endsAt: addUtcCalendarMonths(
          input.grantedAt,
          input.subscription.intervalMonths,
        ).toISOString(),
      }
    : null
  const contract = capturePurchaseContract({
    accountId: input.userId,
    source,
    fulfillment,
    accessPolicy,
    termsVersion: input.purchaseTermsVersion ?? 'controlled-original-fixture-v1',
    billingIntervalMonths: input.subscription?.intervalMonths ?? null,
    purchasedAt: input.grantedAt,
  })
  const now = options.asOf ? new Date(options.asOf) : new Date(),
    consumerId = 'controlled-repository-money-authority'
  const snapshot: FinancialSourceObservation['snapshot'] = {
    version: 1,
    sourceVersion: 1,
    capturedAt: now.toISOString(),
    facts: {
      source,
      consumerId,
      status:
        source.kind === 'subscription' ? (options.canceledAt ? 'CANCELED' : 'ACTIVE') : 'PAID',
      billingIntervalMonths: input.subscription?.intervalMonths ?? null,
      renewalStoppedAt: options.canceledAt?.toISOString() ?? null,
      purchaseContract: null,
      captures: [
        {
          paymentId: input.paymentId,
          providerPaymentId: `controlled:${input.paymentId}`,
          state: 'PAID' as const,
          amountInCents: '9700',
          currency: 'BRL' as const,
          paidAt: input.grantedAt.toISOString(),
          refundedAt: null,
          billingPeriod: period,
          ledgerConfirmed: true,
        },
        ...(options.additionalCaptures ?? []),
      ].sort((a, b) => (a.paymentId < b.paymentId ? -1 : a.paymentId > b.paymentId ? 1 : 0)),
    },
  }
  const observation: FinancialSourceObservation = {
    version: 1,
    observedAt: now.toISOString(),
    snapshot,
    reference: {
      version: 1,
      eventId: randomUUID(),
      source,
      consumerId,
      sourceVersion: 1,
      snapshotHash: await sha256Hex(canonicalJson(snapshot)),
    },
  }
  const grant = new GrantEntitlementService({
    catalog,
    entitlements: new DrizzleEntitlementRepository(db),
    purchaseContracts: new DrizzlePurchaseContractRepository(db),
    unitOfWork: new DrizzleGrantEntitlementUnitOfWork(db),
    graceDays: 3,
    newId: randomUUID,
  })
  const prepared = await grant.prepare({
    ...input,
    purchaseFulfillment: fulfillment,
    purchaseTermsVersion: contract.proposal.termsVersion,
    accessPolicy,
    ...(input.subscription && period
      ? { subscription: { ...input.subscription, billingPeriod: period } }
      : {}),
  })
  const result = await new DrizzleFinancialSourceUnitOfWork(
    db,
    options.asOf ? () => new Date(now) : undefined,
  ).run(
    {
      accountId: input.userId,
      expectedConsumerId: consumerId,
      requested: observation.reference,
      observation,
      contractHash: contract.contractHash,
    },
    async (scope) => {
      const result = await prepared.apply(scope)
      await scope.normalizeRights()
      return result
    },
  )
  if (!result.value) throw new Error('Fixture purchase was not applied')
  return result.value
}
