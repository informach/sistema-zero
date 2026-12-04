import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFamilyBonusBasis } from '@sistemazero/core/referrals'
import { buildFamilyOrder } from '../../src/server/family-order/build-order'
import { familyReferralBasisMetadata } from '../../src/server/family-order/referral-basis'
import { ANNUAL_LIBRARY, acceptancesFor, familyQuote, MONTHLY_PLAN } from '../fixtures/family-order'

function build(items: Parameters<typeof familyQuote>[0], creditCents = 0) {
  const quote = familyQuote(items)
  return buildFamilyOrder({
    orderId: randomUUID(),
    accountId: randomUUID(),
    quote,
    acceptances: acceptancesFor(quote),
    libraryIds: { school: randomUUID() },
    workshops: [],
    creditCents,
    acceptedAt: '2026-12-01T12:02:00.000Z',
  }).snapshot
}

test('proposta Família: a cobrança da base leva a base do bônus do embaixador; a biblioteca não', () => {
  const snapshot = build([MONTHLY_PLAN, ANNUAL_LIBRARY])
  const base = snapshot.components.find((item) => item.duration.kind === 'billing_cycle')
  const library = snapshot.components.find((item) => item !== base)
  if (!base || !library) throw new Error('Componentes ausentes.')
  const line = snapshot.pricingQuoteSnapshot.lines.find((item) => item.componentId === base.id)
  expect(readFamilyBonusBasis(familyReferralBasisMetadata(snapshot, [base.id]))).toEqual({
    offerId: base.sourceOffer.offerId,
    listPriceCents: base.grossCents,
    eligiblePaidCents: line?.newMoneyCents ?? -1,
    cycleMonths: 1,
  })
  expect(familyReferralBasisMetadata(snapshot, [library.id])).toEqual({})
  // Uma cobrança com a base e outro componente ainda mede só a linha da base.
  expect(
    readFamilyBonusBasis(familyReferralBasisMetadata(snapshot, [library.id, base.id]))
      ?.eligiblePaidCents,
  ).toBe(line?.newMoneyCents)
})

test('proposta Família: compra sem plano principal não grava base de bônus', () => {
  const snapshot = build([ANNUAL_LIBRARY])
  expect(
    familyReferralBasisMetadata(
      snapshot,
      snapshot.components.map((item) => item.id),
    ),
  ).toEqual({})
})
