import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { z } from 'zod'
import {
  PurchasedOfferComponentSchema,
  PurchasedOfferSnapshotV2Schema,
} from '../src/family-commerce'

type ComponentInput = z.input<typeof PurchasedOfferComponentSchema>
type PurchaseInput = z.input<typeof PurchasedOfferSnapshotV2Schema>
const quotedAt = '2026-11-29T12:00:00.000Z'
const acceptedAt = '2026-11-29T12:01:00.000Z'
const expiresAt = '2026-11-29T12:15:00.000Z'

function component(): ComponentInput {
  return {
    id: randomUUID(),
    description: 'Família completa por 12 meses',
    grossCents: 97000,
    discountCents: 0,
    netCents: 97000,
    sourceOffer: {
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 1,
      termsVersion: 'component-v1',
      termsSha256: 'a'.repeat(64),
      acceptanceRecordRef: randomUUID(),
      acceptedAt,
    },
    resources: [
      { kind: 'journey', audience: 'kids' },
      { kind: 'arquipelago', worldRef: 'vagalume' },
    ],
    actions: ['start', 'continue', 'read', 'execute'],
    profileCapacity: 2,
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: { kind: 'calendar_months', months: 12 },
    occurrencePriceAllocations: [],
    billingAgreementRef: null,
    autoRenew: false,
    guaranteeDays: 7,
    refundPolicyVersion: 'refund-v1',
    profileAllocationPolicyVersion: 'allocation-v1',
    fulfillmentPolicyVersion: 'fulfillment-v1',
  }
}

function purchase(components: ComponentInput[] = [component()]): PurchaseInput {
  const saleTotal = components.reduce((sum, line) => sum + line.netCents, 0)
  const recurring = components.filter((line) => line.duration.kind === 'billing_cycle').length
  return {
    version: 2,
    orderId: randomUUID(),
    checkoutOfferRef: null,
    pricingMode:
      recurring === 0 ? 'one_time' : recurring === components.length ? 'subscription' : 'mixed',
    currency: 'BRL',
    listPriceCents: components.reduce((sum, line) => sum + line.grossCents, 0),
    discountCents: components.reduce((sum, line) => sum + line.discountCents, 0),
    saleTotalCents: saleTotal,
    appliedCreditCents: 0,
    newMoneyChargedCents: saleTotal,
    pricingQuoteSnapshot: {
      id: randomUUID(),
      quotedAt,
      expiresAt,
      currency: 'BRL',
      lines: components.map((line) => ({
        componentId: line.id,
        priceScheduleId: randomUUID(),
        priceScheduleVersion: 1,
        qualifyingQuantity: 1,
        billableQuantity: 1,
        quantityBasis: { kind: 'purchase_selection', operationId: randomUUID() },
        blocks: [
          {
            from: 1,
            through: 1,
            quantity: 1,
            unitPriceCents: line.grossCents,
            subtotalCents: line.grossCents,
          },
        ],
        grossCents: line.grossCents,
        discountCents: line.discountCents,
        netCents: line.netCents,
        creditAppliedCents: 0,
        newMoneyCents: line.netCents,
      })),
      saleTotalCents: saleTotal,
      appliedCreditCents: 0,
      newMoneyChargedCents: saleTotal,
      acceptedTermsVersion: 'terms-v1',
    },
    components,
    termsVersion: 'terms-v1',
    acceptedAt,
    buyerRecordRef: randomUUID(),
    fiscalRecipientRecordRef: randomUUID(),
  }
}

describe('snapshot comercial V2 imutável por componente', () => {
  test('aquisição agendada ou renovada não ultrapassa o término coterminal', () => {
    const item = component()
    const coterminal: ComponentInput = {
      ...item,
      duration: {
        kind: 'co_termed',
        parentComponentId: randomUUID(),
        parentContractVersion: 1,
        endsAt: '2026-12-02T12:00:00.000Z',
      },
      acquisition: {
        kind: 'scheduled_license',
        startsAt: '2026-12-01T12:00:00.000Z',
        endsAt: '2026-12-03T12:00:00.000Z',
      },
    }
    expect(PurchasedOfferComponentSchema.safeParse(coterminal).success).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...coterminal,
        acquisition: {
          kind: 'renew_license',
          targetLicenseId: randomUUID(),
          expectedLicenseVersion: 1,
          acquiredStartsAt: '2026-12-01T12:00:00.000Z',
          acquiredEndsAt: '2026-12-03T12:00:00.000Z',
        },
      }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...coterminal,
        acquisition: {
          kind: 'scheduled_license',
          startsAt: '2026-12-01T12:00:00.000Z',
          endsAt: '2026-12-02T12:00:00.000Z',
        },
      }).success,
    ).toBe(true)
  })

  test('frequências diferentes exigem acordos de cobrança distintos', () => {
    const agreementId = randomUUID()
    const monthly: ComponentInput = {
      ...component(),
      duration: { kind: 'billing_cycle', intervalMonths: 1 },
      autoRenew: true,
      billingAgreementRef: agreementId,
    }
    const yearly: ComponentInput = {
      ...component(),
      duration: { kind: 'billing_cycle', intervalMonths: 12 },
      autoRenew: true,
      billingAgreementRef: agreementId,
    }
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([monthly, yearly])).success).toBe(
      false,
    )
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse(
        purchase([monthly, { ...yearly, billingAgreementRef: randomUUID() }]),
      ).success,
    ).toBe(true)
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse(
        purchase([monthly, { ...monthly, id: randomUUID() }]),
      ).success,
    ).toBe(true)
  })

  test('congela preço, termos, aquisição e tomador sem converter snapshots anteriores', () => {
    const input = purchase()
    const parsed = PurchasedOfferSnapshotV2Schema.parse(input)
    expect(parsed.pricingMode).toBe('one_time')
    expect(parsed.components[0]?.autoRenew).toBe(false)
    expect(parsed.components[0]?.profileCapacity).toBe(2)
    const item = parsed.components[0]
    if (!item) throw new Error('Componente ausente.')
    expect(Reflect.set(parsed, 'saleTotalCents', 1)).toBe(false)
    expect(Reflect.set(item.sourceOffer, 'termsVersion', 'changed')).toBe(false)
    expect(Reflect.set(item.duration, 'months', 1)).toBe(false)
    expect(PurchasedOfferSnapshotV2Schema.safeParse({ ...input, version: 1 }).success).toBe(false)
  })

  test('cobra somente o que foi cotado e conserva desconto, crédito e dinheiro novo', () => {
    const input = purchase()
    for (const patch of [
      { listPriceCents: 1 },
      { discountCents: 1 },
      { saleTotalCents: 1 },
      { appliedCreditCents: 1 },
      { newMoneyChargedCents: 1 },
      { termsVersion: 'other' },
    ])
      expect(PurchasedOfferSnapshotV2Schema.safeParse({ ...input, ...patch }).success).toBe(false)
    const item = component()
    const changed = { ...item, grossCents: item.grossCents + 1, netCents: item.netCents + 1 }
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse({ ...input, components: [changed] }).success,
    ).toBe(false)
    const quote = input.pricingQuoteSnapshot
    const line = quote.lines[0]
    if (!line) throw new Error('Linha ausente.')
    const credited = {
      ...input,
      appliedCreditCents: 1000,
      newMoneyChargedCents: 96000,
      pricingQuoteSnapshot: {
        ...quote,
        appliedCreditCents: 1000,
        newMoneyChargedCents: 96000,
        lines: [{ ...line, creditAppliedCents: 1000, newMoneyCents: 96000 }],
      },
    }
    expect(PurchasedOfferSnapshotV2Schema.safeParse(credited).success).toBe(true)
  })

  test('aceite usa validade semiaberta e cada componente registra termos dentro da contratação', () => {
    const input = purchase()
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse({ ...input, acceptedAt: expiresAt }).success,
    ).toBe(false)
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse({ ...input, acceptedAt: '2026-11-29T11:59:59.000Z' })
        .success,
    ).toBe(false)
    const item = component()
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse(
        purchase([{ ...item, sourceOffer: { ...item.sourceOffer, acceptedAt: expiresAt } }]),
      ).success,
    ).toBe(false)
  })

  test('pedido misto distingue acordo recorrente de aquisição avulsa', () => {
    const recurring: ComponentInput = {
      ...component(),
      duration: { kind: 'billing_cycle', intervalMonths: 1 },
      autoRenew: true,
      billingAgreementRef: randomUUID(),
    }
    const mixed = purchase([recurring, component()])
    expect(PurchasedOfferSnapshotV2Schema.parse(mixed).pricingMode).toBe('mixed')
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse({ ...mixed, pricingMode: 'subscription' }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({ ...recurring, billingAgreementRef: null }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({ ...component(), autoRenew: true }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({ ...component(), billingAgreementRef: randomUUID() })
        .success,
    ).toBe(false)
  })

  test('oficina rateia uma vez cada ocorrência e mantém a soma para estorno parcial', () => {
    const left = randomUUID(),
      right = randomUUID()
    const item: ComponentInput = {
      ...component(),
      grossCents: 8990,
      netCents: 8990,
      duration: {
        kind: 'workshop_occurrences',
        offeringId: randomUUID(),
        occurrenceIds: [left, right],
        preparationStartsAt: quotedAt,
        continuationEndsAt: '2026-12-29T12:00:00.000Z',
        exportEndsAt: '2027-02-27T12:00:00.000Z',
      },
      occurrencePriceAllocations: [
        { occurrenceId: left, netCents: 4495 },
        { occurrenceId: right, netCents: 4495 },
      ],
    }
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([item])).success).toBe(true)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...item,
        occurrencePriceAllocations: [{ occurrenceId: left, netCents: 8990 }],
      }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...item,
        occurrencePriceAllocations: [
          { occurrenceId: left, netCents: 4495 },
          { occurrenceId: left, netCents: 4495 },
        ],
      }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...item,
        occurrencePriceAllocations: [
          { occurrenceId: left, netCents: 4494 },
          { occurrenceId: right, netCents: 4495 },
        ],
      }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...component(),
        occurrencePriceAllocations: item.occurrencePriceAllocations,
      }).success,
    ).toBe(false)
  })

  test('recusa componentes duplicados, períodos inválidos e cobrança de avatar/quarto', () => {
    const item = component()
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([item, item])).success).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...item,
        acquisition: { kind: 'scheduled_license', startsAt: acceptedAt, endsAt: acceptedAt },
      }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...item,
        acquisition: {
          kind: 'renew_license',
          targetLicenseId: randomUUID(),
          expectedLicenseVersion: 1,
          acquiredStartsAt: acceptedAt,
          acquiredEndsAt: quotedAt,
        },
      }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...item,
        duration: {
          kind: 'co_termed',
          parentComponentId: item.id,
          parentContractVersion: 1,
          endsAt: expiresAt,
        },
      }).success,
    ).toBe(false)
    for (const feature of ['avatar', 'personal_room'])
      expect(
        PurchasedOfferComponentSchema.safeParse({
          ...item,
          resources: [{ kind: 'profile_native', profileId: randomUUID(), feature }],
        }).success,
      ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...item,
        resources: [{ kind: 'created_work', workId: randomUUID(), tool: 'studio' }],
      }).success,
    ).toBe(false)
  })
})
