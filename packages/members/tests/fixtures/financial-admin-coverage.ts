import { createHash, randomUUID } from 'node:crypto'
import type { FinancialSourceSnapshot } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import {
  type EntitlementAdminActionRecord,
  hashEntitlementAdminAction,
} from '../../src/domain/entitlement/entitlement-admin-action'
import { normalizeEntitlementFinancialCoverage } from '../../src/domain/entitlement/financial-admin-coverage'

const day = (value: number) => new Date(Date.UTC(2026, 10, value)).toISOString()
const terms = {
  accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
  oneTimeStartsAt: null,
}
function fixture() {
  const scope = {
    entitlementId: randomUUID(),
    ownerId: randomUUID(),
    productId: randomUUID(),
    sourceKind: 'subscription' as const,
    sourceId: randomUUID(),
    snapshotHash: 'a'.repeat(64),
  }
  const item = EntitlementAggregate.grant({
    id: scope.entitlementId,
    userId: scope.ownerId,
    productId: scope.productId,
    productKind: 'tool',
    accessType: 'course',
    courseRef: 'studio',
    offerId: randomUUID(),
    sourceKind: scope.sourceKind,
    sourceId: scope.sourceId,
    grantedAt: new Date(day(1)),
    expiresAt: new Date(day(60)),
    idempotencyKey: `subscription:${scope.sourceId}:${scope.productId}`,
    snapshot: {
      productId: scope.productId,
      offerId: randomUUID(),
      offerSlug: 'controlled',
      sku: 'controlled',
      name: 'Controlled',
      kind: 'tool',
      accessType: 'course',
      courseRef: 'studio',
      fulfillment: null,
      resolvedAt: day(1),
    },
  })
  scope.snapshotHash = createHash('sha256').update(canonicalJson(item.snapshot)).digest('hex')
  const snapshot: FinancialSourceSnapshot = {
    version: 1,
    sourceVersion: 7,
    capturedAt: day(30),
    facts: {
      source: { kind: 'subscription', id: scope.sourceId },
      consumerId: 'controlled-financial-owner',
      status: 'ACTIVE',
      billingIntervalMonths: 1,
      renewalStoppedAt: null,
      purchaseContract: null,
      captures: [],
    },
  }
  const actions: EntitlementAdminActionRecord[] = []
  let version = 0
  function act(action: 'revoke' | 'expire' | 'extend', at: number, until = 20) {
    const before = item.toSnapshot(),
      now = new Date(day(at))
    if (action === 'revoke') item.revoke(now)
    else if (action === 'expire') item.expire(now)
    else if (item.status !== 'active') item.reactivate(new Date(day(until)), now)
    else item.extendTo(new Date(day(until)), now)
    const after = item.toSnapshot(),
      definition = {
        ...scope,
        id: randomUUID(),
        recordVersion: 2 as const,
        actorId: randomUUID(),
        previousVersion: version,
        resultingVersion: ++version,
        action,
        effectiveAt: day(at),
        createdAt: day(at),
        requestedExpiresAt: action === 'extend' ? day(until) : null,
        previousStatus: before.status,
        previousExpiresAt: before.expiresAt?.toISOString() ?? null,
        previousRevokedAt: before.revokedAt?.toISOString() ?? null,
        resultingStatus: after.status,
        resultingExpiresAt: after.expiresAt?.toISOString() ?? null,
        resultingRevokedAt: after.revokedAt?.toISOString() ?? null,
      }
    const record = { ...definition, payloadHash: hashEntitlementAdminAction(definition) }
    actions.push(record)
    return record
  }
  function capture(paid = 1, starts = 1, ends = 60, refund: number | null = null) {
    const paymentId = randomUUID()
    snapshot.facts.captures.push({
      paymentId,
      providerPaymentId: `controlled:${paymentId}`,
      state: refund === null ? 'PAID' : 'REFUNDED',
      amountInCents: '9700',
      currency: 'BRL',
      paidAt: day(paid),
      refundedAt: refund === null ? null : day(refund),
      billingPeriod: { startsAt: day(starts), endsAt: day(ends) },
      ledgerConfirmed: true,
    })
    return paymentId
  }
  return {
    scope,
    snapshot,
    actions,
    row: () => ({ ...item.toSnapshot(), version }),
    act,
    capture,
    input: () => ({ snapshot, terms, scope, actions, asOf: day(30) }),
    resolve: () =>
      normalizeEntitlementFinancialCoverage({ snapshot, terms, scope, actions, asOf: day(30) }),
  }
}

export {
  day as financialCoverageDay,
  fixture as financialAdminCoverageFixture,
  terms as financialCoverageTerms,
}
