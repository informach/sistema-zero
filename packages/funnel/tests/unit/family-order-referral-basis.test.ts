import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFamilyBonusBasis } from '@sistemazero/core/referrals'
import { buildFamilyOrder } from '../../src/server/family-order/build-order'
import { familyReferralBasisMetadata } from '../../src/server/family-order/referral-basis'
import {
  ANNUAL_EXTRA,
  ANNUAL_LIBRARY,
  ANNUAL_PLAN,
  acceptancesFor,
  familyQuote,
  MONTHLY_PLAN,
} from '../fixtures/family-order'

function build(items: Parameters<typeof familyQuote>[0], credit = 0) {
  const quote = familyQuote(items)
  const base = quote.components.find((item) => item.benefits.familyProfileCapacity > 0)
  if (credit > 0 && !base) throw new Error('Crédito sem base na prova.')
  return buildFamilyOrder({
    orderId: randomUUID(),
    accountId: randomUUID(),
    quote,
    acceptances: acceptancesFor(quote),
    libraryIds: { school: randomUUID() },
    workshops: [],
    courseCredit:
      credit > 0 && base ? { baseComponentId: base.componentId, creditCents: credit } : null,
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

test('FAM-12: anual à vista leva ciclo 12 e só o dinheiro da base ao bônus', () => {
  for (const credit of [0, 10000, ANNUAL_PLAN.cents]) {
    const snapshot = build([ANNUAL_PLAN, ANNUAL_EXTRA], credit)
    const base = snapshot.components[0]
    const extra = snapshot.components[1]
    if (!base || !extra) throw new Error('Componentes ausentes.')
    expect(base.duration).toEqual({ kind: 'calendar_months', months: 12 })
    expect(base.autoRenew).toBe(false)
    expect(
      readFamilyBonusBasis(familyReferralBasisMetadata(snapshot, [base.id, extra.id])),
    ).toEqual({
      offerId: base.sourceOffer.offerId,
      listPriceCents: ANNUAL_PLAN.cents,
      eligiblePaidCents: ANNUAL_PLAN.cents - credit,
      cycleMonths: 12,
    })
    expect(familyReferralBasisMetadata(snapshot, [extra.id])).toEqual({})
  }
})

test('FAM-12: renovar a licença anual com novo aceite não cria aquisição com bônus', () => {
  const snapshot = build([ANNUAL_PLAN])
  const renewal = {
    ...snapshot,
    components: snapshot.components.map((item) => ({
      ...item,
      acquisition: {
        kind: 'renew_license' as const,
        targetLicenseId: randomUUID(),
        expectedLicenseVersion: 1,
        acquiredStartsAt: '2027-12-01T12:00:00.000Z',
        acquiredEndsAt: '2028-12-01T12:00:00.000Z',
      },
    })),
  }
  expect(
    familyReferralBasisMetadata(
      renewal,
      renewal.components.map((item) => item.id),
    ),
  ).toEqual({})
})

test('indicação somente na cobrança base, mensal e anual', () => {
  const referral = { code: 'ana-123', accountId: randomUUID() }
  for (const item of [MONTHLY_PLAN, ANNUAL_PLAN]) {
    const snapshot = build([item, ANNUAL_LIBRARY])
    const base = snapshot.components[0]
    if (!base) throw new Error('Faltou a base')
    for (const c of snapshot.components) {
      const metadata = familyReferralBasisMetadata(snapshot, [c.id], referral)
      if (c === base)
        expect(metadata).toMatchObject({
          origemCodigo: referral.code,
          accountUserId: referral.accountId,
        })
      else expect(metadata).toEqual({})
    }
  }
})
