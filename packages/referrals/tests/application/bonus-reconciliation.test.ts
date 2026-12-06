import { expect, test } from 'bun:test'
import {
  type BonusLedgerEntry,
  basisContext,
  bonusView,
} from '../../src/domain/bonus-reconciliation'
import { financialFact, refund } from '../support/bonus-financial-facts'

function view(fact = financialFact(), paid: number | null = null, extra: BonusLedgerEntry[] = []) {
  return bonusView({
    bonusCents: 26000,
    status: paid === null ? 'eligible' : 'paid',
    paidBonusCents: paid,
    context: basisContext(fact),
    entries: [
      {
        sequence: '1',
        key: 'source',
        createdAt: new Date(),
        data: { kind: 'source', fact, hash: 'a'.repeat(64), checkedAt: new Date().toISOString() },
      },
      ...extra,
    ],
  })
}
test('base-only cumulative ratio; extra never reduces base; fragments and order preserve the result', () => {
  const base = financialFact()
  expect(
    view({ ...base, partialRefunds: [refund(base, { component: 'extra', amount: '26950' })] })
      .effectiveBonusCents,
  ).toBe(26000)
  const a = refund(base, { amount: '79750' })
  const b = refund(base, { id: '00000000-0000-4000-8000-000000000010', amount: '79750' })
  expect(view({ ...base, partialRefunds: [a, b] }).effectiveBonusCents).toBe(13000)
  expect(view({ ...base, partialRefunds: [b, a] }).effectiveBonusCents).toBe(13000)
  expect(view({ ...base, partialRefunds: [refund(base)] }, 26000).contractualOutstandingCents).toBe(
    13000,
  )
})
test('pending/unknown and unclassified facts are not a settled zero; full refund preserves the paid amount', () => {
  const base = financialFact()
  expect(view({ ...base, partialRefunds: [refund(base, { state: 'UNKNOWN' })] }).reviewState).toBe(
    'pending',
  )
  expect(
    view({ ...base, partialRefunds: [refund(base, { state: 'UNKNOWN' })] }).effectiveBonusCents,
  ).toBeNull()
  expect(view({ ...base, partialRefunds: [refund(base, { legacy: true })] }).reviewState).toBe(
    'needs_review',
  )
  expect(
    view({
      ...base,
      partialRefunds: [refund(base, { component: 'extra', state: 'UNKNOWN', amount: '1000' })],
    }).effectiveBonusCents,
  ).toBe(26000)
  const full = view({ ...base, status: 'REFUNDED', fullRefundState: 'SUCCEEDED' }, 26000)
  expect(full.effectiveBonusCents).toBe(0)
  expect(full.paidBonusCents).toBe(26000)
  expect(full.contractualOutstandingCents).toBe(26000)
})
