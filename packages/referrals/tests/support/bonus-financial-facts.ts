import {
  type ReferralBonusPaymentFact,
  ReferralBonusPaymentFactSchema,
} from '@sistemazero/core/commerce/family-refund-attribution'
import type { BonusReconciliationService } from '../../src/application/conversions/bonus-reconciliation.service'
import { bonusAllocationHash } from '../../src/domain/bonus-reconciliation'
import { CurrentBonusAdminAuthority } from '../../src/domain/current-bonus-admin-authority'
import type {
  BonusAction,
  BonusFinancialEvidence,
} from '../../src/domain/ports/bonus-reconciliation.port'

export const uuid = (suffix: string) => `00000000-0000-4000-8000-${suffix.padStart(12, '0')}`
export const paymentId = uuid('1')
export function financialFact(
  overrides: Partial<ReferralBonusPaymentFact> = {},
): ReferralBonusPaymentFact {
  return ReferralBonusPaymentFactSchema.parse({
    paymentId,
    resolution: 'found',
    consumerId: 'owner-real-not-funnel',
    version: 1,
    status: 'PAID',
    amountCents: '372900',
    fullRefundState: null,
    allocation: {
      version: 1,
      familyId: uuid('2'),
      orderId: uuid('3'),
      chargeId: uuid('4'),
      chargeKind: 'one_time',
      components: [
        { componentId: uuid('5'), offerId: uuid('6'), role: 'base', cashCents: 319000 },
        { componentId: uuid('7'), offerId: uuid('8'), role: 'extra', cashCents: 53900 },
      ],
    },
    bonusBasisState: 'qualified',
    bonusBasis: {
      offerId: uuid('6'),
      eligiblePaidCents: 319000,
      listPriceCents: 319000,
      cycleMonths: 12,
    },
    partialRefunds: [],
    ...overrides,
  })
}
export function refund(
  fact: ReferralBonusPaymentFact,
  opts: {
    id?: string
    component?: 'base' | 'extra'
    amount?: string
    state?: 'SUCCEEDED' | 'UNKNOWN' | 'REJECTED'
    legacy?: boolean
  } = {},
): ReferralBonusPaymentFact['partialRefunds'][number] {
  const component = fact.allocation?.components.find((c) => c.role === (opts.component ?? 'base'))
  const state = opts.state ?? 'SUCCEEDED'
  return {
    id: opts.id ?? uuid('9'),
    amountCents: opts.amount ?? '159500',
    state,
    completedAt: state === 'UNKNOWN' ? null : new Date().toISOString(),
    attribution:
      opts.legacy || !fact.allocation || !component
        ? null
        : {
            kind: 'family_component_v1',
            qualification: 'qualified',
            familyId: fact.allocation.familyId,
            orderId: fact.allocation.orderId,
            chargeId: fact.allocation.chargeId,
            componentId: component.componentId,
            allocationHash: bonusAllocationHash(fact.allocation),
          },
  }
}
/** Explicit source-protocol double only. The SQL test uses real tables/locks/transactions. */
export function evidence(fact: ReferralBonusPaymentFact): BonusFinancialEvidence {
  const start = Date.now()
  let closed = false
  return {
    facts: [structuredClone(fact)],
    checkedAt: new Date(start).toISOString(),
    validUntil: new Date(start + 2000).toISOString(),
    assertCurrent() {
      if (closed || Date.now() >= start + 2000) {
        closed = true
        throw new Error('fixture lease closed')
      }
      return Date.now()
    },
  }
}

/** Explicit Auth-source protocol double; no claim of real Auth/session integration. */
export async function adminAuthority(
  id: string,
  action: BonusAction,
  sessionExpiresAt = new Date(Date.now() + 60000).toISOString(),
) {
  return CurrentBonusAdminAuthority.capture({
    actor: { userId: action.actorId, sessionId: uuid('900'), sessionExpiresAt },
    id,
    kind: action.kind,
    body: action.command,
    read: async (request) => {
      const at = Date.now()
      return {
        state: 'resolved',
        request,
        accountId: request.actor.userId,
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      }
    },
  })
}
export async function act(service: BonusReconciliationService, id: string, action: BonusAction) {
  return service.act(id, action, await adminAuthority(id, action))
}
