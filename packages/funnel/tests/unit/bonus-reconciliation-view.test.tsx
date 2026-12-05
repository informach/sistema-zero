import { expect, test } from 'bun:test'
import type { BonusReconciliationView } from '@sistemazero/core/referrals/bonus-reconciliation'
import { renderToStaticMarkup } from 'react-dom/server'
import EmbaixadorBonus, { type BonusItem, bonusLabel } from '../../src/islands/EmbaixadorBonus'

const statement: BonusReconciliationView = {
  originalBonusCents: 26000,
  effectiveBonusCents: 13000,
  paidBonusCents: 26000,
  contractualOutstandingCents: 13000,
  settledCents: 0,
  reviewState: 'ready',
  paidAmountKind: 'recorded',
  ledgerVersion: '4',
  asOf: new Date().toISOString(),
}
const item: BonusItem = {
  id: 'conversion-test',
  status: 'paid',
  bonusCents: 26000,
  paidMarkedAt: new Date().toISOString(),
  subscribedAt: new Date().toISOString(),
  reconciliation: statement,
}
test('ambassador statement shows original/net/paid and contractual difference without a bank debit promise or family details', () => {
  const html = renderToStaticMarkup(
    <EmbaixadorBonus
      token={'t'.repeat(30)}
      bonus={{ pixKey: 'pix@example.test', items: [item] }}
    />,
  ).replace(/\s/g, ' ')
  expect(html.includes('Original R$ 260,00')).toBe(true)
  expect(html.includes('Líquido R$ 130,00')).toBe(true)
  expect(html.includes('Marcado pago: R$ 260,00')).toBe(true)
  expect(html.includes('sem débito automático')).toBe(true)
  expect(html.includes('familyId')).toBe(false)
  expect(html.includes('actorId')).toBe(false)
})
test('unqualified/unknown is not zero or released Pix; original zero is not labeled as a refund', () => {
  const held: BonusItem = {
    ...item,
    status: 'eligible',
    reconciliation: {
      ...statement,
      effectiveBonusCents: null,
      contractualOutstandingCents: null,
      reviewState: 'pending',
    },
  }
  expect(bonusLabel(held, true)).toBe('Em conferência financeira')
  expect(bonusLabel({ ...item, reconciliation: null }, true)).toBe('Em conferência financeira')
  expect(
    bonusLabel(
      {
        ...item,
        bonusCents: 0,
        reconciliation: {
          ...statement,
          originalBonusCents: 0,
          effectiveBonusCents: 0,
          paidBonusCents: null,
          contractualOutstandingCents: 0,
        },
      },
      true,
    ),
  ).toBe('Sem bônus em dinheiro nesta indicação')
  const html = renderToStaticMarkup(
    <EmbaixadorBonus token={'t'.repeat(30)} bonus={{ pixKey: null, items: [held] }} />,
  )
  expect(html.includes('Líquido em conferência')).toBe(true)
  expect(html.includes('liberado, falta a sua chave Pix')).toBe(false)
})
