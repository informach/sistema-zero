import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { z } from 'zod'
import {
  isFamilyBaseDelivery,
  PurchasedOfferComponentSchema,
  PurchasedOfferSnapshotV2Schema,
} from '../src/family-commerce'

type ComponentInput = z.input<typeof PurchasedOfferComponentSchema>
type PurchaseInput = z.input<typeof PurchasedOfferSnapshotV2Schema>
const quotedAt = '2026-11-29T12:00:00.000Z'
const acceptedAt = '2026-11-29T12:01:00.000Z'
const expiresAt = '2026-11-29T12:15:00.000Z'

test('a base familiar reconhece o catálogo integral e preserva a entrega histórica', () => {
  const base = PurchasedOfferComponentSchema.parse(component()).delivery
  expect(isFamilyBaseDelivery(base)).toBe(true)
  expect(
    isFamilyBaseDelivery({
      kind: 'resource_access',
      resources: [{ kind: 'digital_catalog', audience: 'family' }],
      actions: ['read', 'start'],
      profileCapacity: 2,
    }),
  ).toBe(true)
  expect(
    isFamilyBaseDelivery({
      kind: 'resource_access',
      resources: [{ kind: 'activity_library', libraryId: randomUUID(), catalogAudience: 'family' }],
      actions: ['read'],
      profileCapacity: 2,
    }),
  ).toBe(false)
  expect(
    isFamilyBaseDelivery({
      kind: 'resource_access',
      resources: [{ kind: 'digital_catalog', audience: 'family' }],
      actions: ['read'],
      profileCapacity: null,
    }),
  ).toBe(false)
})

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
    delivery: {
      kind: 'resource_access',
      resources: [
        { kind: 'journey', audience: 'kids' },
        { kind: 'arquipelago', worldRef: 'vagalume' },
      ],
      actions: ['start', 'continue', 'read', 'execute'],
      profileCapacity: 2,
    },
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

function extension(baseId: string, profileId = randomUUID()): ComponentInput {
  return {
    ...component(),
    description: 'Perfil adicional',
    grossCents: 47880,
    netCents: 47880,
    delivery: {
      kind: 'family_profile_extension',
      parent: { kind: 'purchase_component', componentId: baseId },
      additionalProfiles: 1,
      allocation: { kind: 'selected_profiles', profileIds: [profileId] },
    },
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
    expect(parsed.components[0]?.delivery).toMatchObject({
      kind: 'resource_access',
      profileCapacity: 2,
    })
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
          delivery: {
            kind: 'resource_access',
            resources: [{ kind: 'profile_native', profileId: randomUUID(), feature }],
            actions: ['read'],
            profileCapacity: 2,
          },
        }).success,
      ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...item,
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'created_work', workId: randomUUID(), tool: 'studio' }],
          actions: ['edit'],
          profileCapacity: 2,
        },
      }).success,
    ).toBe(false)
  })

  test('perfil extra é capacidade ligada ao plano, sem recurso comercial fictício', () => {
    const base = component()
    const extra = extension(base.id)
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([base, extra])).success).toBe(true)
  })

  test('extra não usa biblioteca, referência ausente ou si próprio como plano familiar', () => {
    const base = component(),
      extra = extension(base.id)
    const library: ComponentInput = {
      ...base,
      delivery: {
        kind: 'resource_access',
        resources: [
          { kind: 'activity_library', libraryId: randomUUID(), catalogAudience: 'family' },
        ],
        actions: ['read'],
        profileCapacity: 2,
      },
    }
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([library, extra])).success).toBe(false)
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([extra])).success).toBe(false)
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([extension(extra.id)])).success).toBe(
      false,
    )
  })

  test('extra não cobra o mesmo perfil duas vezes nem esconde quantidade adicional', () => {
    const base = component(),
      profileId = randomUUID()
    const left = extension(base.id, profileId),
      right = extension(base.id, profileId)
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([base, left, right])).success).toBe(
      false,
    )
    const invalid: ComponentInput = {
      ...left,
      delivery: {
        kind: 'family_profile_extension',
        parent: { kind: 'purchase_component', componentId: base.id },
        additionalProfiles: 2,
        allocation: { kind: 'selected_profiles', profileIds: [profileId, randomUUID()] },
      },
    }
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([base, invalid])).success).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...invalid,
        delivery: {
          ...invalid.delivery,
          allocation: { kind: 'selected_profiles', profileIds: [profileId, profileId] },
        },
      }).success,
    ).toBe(false)
  })

  test('extra acompanha acordo e calendário da compra, sem aniversário independente', () => {
    const base = component(),
      extra = extension(base.id)
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse(
        purchase([base, { ...extra, duration: { kind: 'calendar_months', months: 6 } }]),
      ).success,
    ).toBe(false)
    const agreementId = randomUUID()
    const monthly: ComponentInput = {
      ...base,
      duration: { kind: 'billing_cycle', intervalMonths: 1 },
      billingAgreementRef: agreementId,
      autoRenew: true,
    }
    const monthlyExtra: ComponentInput = {
      ...extra,
      duration: monthly.duration,
      billingAgreementRef: agreementId,
      autoRenew: true,
    }
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse(purchase([monthly, monthlyExtra])).success,
    ).toBe(true)
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse(
        purchase([monthly, { ...monthlyExtra, billingAgreementRef: randomUUID() }]),
      ).success,
    ).toBe(false)
    const period = {
      acquiredStartsAt: '2026-12-01T00:00:00.000Z',
      acquiredEndsAt: '2027-12-01T00:00:00.000Z',
    }
    const renewing: ComponentInput = {
      ...base,
      acquisition: {
        kind: 'renew_license',
        targetLicenseId: randomUUID(),
        expectedLicenseVersion: 1,
        ...period,
      },
    }
    const renewingExtra: ComponentInput = {
      ...extra,
      acquisition: {
        kind: 'renew_license',
        targetLicenseId: randomUUID(),
        expectedLicenseVersion: 3,
        ...period,
      },
    }
    expect(
      PurchasedOfferSnapshotV2Schema.safeParse(purchase([renewing, renewingExtra])).success,
    ).toBe(true)
  })

  test('extensão de licença anterior exige referência e versão; servidor revalida a autoridade', () => {
    const input = extension(randomUUID())
    const licenseId = randomUUID()
    const extra: ComponentInput = {
      ...input,
      delivery: {
        kind: 'family_profile_extension',
        parent: { kind: 'existing_family_license', licenseId, expectedLicenseVersion: 1 },
        additionalProfiles: 1,
        allocation: { kind: 'selected_profiles', profileIds: [randomUUID()] },
      },
      // Proposta Família: a extra numa base vigente termina junto com ela, sem acordo próprio.
      duration: {
        kind: 'co_termed',
        parentComponentId: licenseId,
        parentContractVersion: 1,
        endsAt: '2027-01-01T12:05:00.000Z',
      },
      billingAgreementRef: null,
      autoRenew: false,
    }
    expect(PurchasedOfferSnapshotV2Schema.safeParse(purchase([extra])).success).toBe(true)
    // Com a própria periodicidade (ciclo, meses), ela não acompanharia a base.
    expect(
      PurchasedOfferComponentSchema.safeParse({ ...extra, duration: input.duration }).success,
    ).toBe(false)
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...extra,
        delivery: {
          ...extra.delivery,
          parent: {
            kind: 'existing_family_license',
            licenseId: randomUUID(),
            expectedLicenseVersion: 0,
          },
        },
      }).success,
    ).toBe(false)
  })

  test('financeiro do extra pode preceder perfil: capacidade paga fica pendente de escolha', () => {
    const base = component(),
      input = extension(base.id)
    if (input.delivery.kind !== 'family_profile_extension') throw new Error('Extensão ausente.')
    const pending: ComponentInput = {
      ...input,
      delivery: { ...input.delivery, allocation: { kind: 'pending_selection' } },
    }
    const snapshot = PurchasedOfferSnapshotV2Schema.parse(purchase([base, pending]))
    expect(snapshot.components[1]?.delivery).toMatchObject({
      additionalProfiles: 1,
      allocation: { kind: 'pending_selection' },
    })
    expect(
      PurchasedOfferComponentSchema.safeParse({
        ...pending,
        delivery: { ...pending.delivery, additionalProfiles: 0 },
      }).success,
    ).toBe(false)
  })
})
