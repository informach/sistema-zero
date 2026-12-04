import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { z } from 'zod'
import {
  addCalendarMonths,
  applyCourseCreditToBase,
  applyCreditToQuote,
  BenefitDeliveryError,
  benefitDelivery,
  ComponentFulfillmentCommandSchema,
  componentPeriod,
  FundingAllocationSchema,
  fundingGroups,
  OrderComponentFundingConfirmedV1Schema,
} from '../src/commerce/family-order'
import {
  type PricingQuoteSnapshot,
  PricingQuoteSnapshotSchema,
  PurchasedOfferComponentSchema,
} from '../src/family-commerce'

type ComponentInput = z.input<typeof PurchasedOfferComponentSchema>
const acceptedAt = '2026-12-01T12:01:00.000Z'
const fundedAt = '2026-12-01T12:05:00.000Z'
const agreement = randomUUID()

function base(patch: Partial<ComponentInput>): ComponentInput {
  return {
    id: randomUUID(),
    description: 'Componente',
    grossCents: 9700,
    discountCents: 0,
    netCents: 9700,
    sourceOffer: {
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 1,
      termsVersion: 'termos-v1',
      termsSha256: 'a'.repeat(64),
      acceptanceRecordRef: randomUUID(),
      acceptedAt,
    },
    delivery: {
      kind: 'resource_access',
      resources: [{ kind: 'journey', audience: 'kids' }],
      actions: ['start', 'continue', 'read'],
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
    ...patch,
  }
}
const occurrence = randomUUID()
const monthlyPlan = PurchasedOfferComponentSchema.parse(
  base({
    description: 'Família completa mensal',
    duration: { kind: 'billing_cycle', intervalMonths: 1 },
    billingAgreementRef: agreement,
    autoRenew: true,
  }),
)
const annualLibrary = PurchasedOfferComponentSchema.parse(
  base({
    description: 'Biblioteca Escolar por 12 meses',
    grossCents: 19900,
    netCents: 19900,
    delivery: {
      kind: 'resource_access',
      resources: [{ kind: 'activity_library', libraryId: randomUUID(), catalogAudience: 'family' }],
      actions: ['start', 'continue', 'read'],
      profileCapacity: 2,
    },
  }),
)
const workshop = PurchasedOfferComponentSchema.parse(
  base({
    description: 'Oficina oficial online',
    grossCents: 8990,
    netCents: 8990,
    delivery: {
      kind: 'resource_access',
      resources: [{ kind: 'workshop_occurrence', occurrenceId: occurrence }],
      actions: ['start', 'read'],
      profileCapacity: null,
    },
    duration: {
      kind: 'workshop_occurrences',
      offeringId: randomUUID(),
      occurrenceIds: [occurrence],
      preparationStartsAt: '2026-12-10T12:00:00.000Z',
      continuationEndsAt: '2027-01-09T12:00:00.000Z',
      exportEndsAt: '2027-03-10T12:00:00.000Z',
    },
    occurrencePriceAllocations: [{ occurrenceId: occurrence, netCents: 8990 }],
  }),
)

function quote(components: readonly { id: string; netCents: number }[]): PricingQuoteSnapshot {
  const total = components.reduce((sum, item) => sum + item.netCents, 0)
  return PricingQuoteSnapshotSchema.parse({
    id: randomUUID(),
    quotedAt: '2026-12-01T12:00:00.000Z',
    expiresAt: '2026-12-01T12:15:00.000Z',
    currency: 'BRL',
    lines: components.map((item) => ({
      componentId: item.id,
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
          unitPriceCents: item.netCents,
          subtotalCents: item.netCents,
        },
      ],
      grossCents: item.netCents,
      discountCents: 0,
      netCents: item.netCents,
      creditAppliedCents: 0,
      newMoneyCents: item.netCents,
    })),
    saleTotalCents: total,
    appliedCreditCents: 0,
    newMoneyChargedCents: total,
    acceptedTermsVersion: 'termos-v1',
  })
}

describe('P1-05: pedido com componentes independentes', () => {
  test('cenário 1: mensal, anual e oficina não compartilham vigência', () => {
    const cycle = { startsAt: fundedAt, endsAt: '2027-01-01T12:05:00.000Z' }
    expect(componentPeriod(monthlyPlan, fundedAt, cycle)).toEqual(cycle)
    expect(componentPeriod(monthlyPlan, fundedAt, null)).toBeNull()
    expect(componentPeriod(annualLibrary, fundedAt, cycle)).toEqual({
      startsAt: fundedAt,
      endsAt: '2027-12-01T12:05:00.000Z',
    })
    expect(componentPeriod(workshop, fundedAt, cycle)).toBeNull()
  })

  test('meses de calendário respeitam o último dia do mês', () => {
    expect(addCalendarMonths('2026-01-31T10:00:00.000Z', 1)).toBe('2026-02-28T10:00:00.000Z')
    expect(addCalendarMonths('2027-12-31T10:00:00.000Z', 2)).toBe('2028-02-29T10:00:00.000Z')
  })

  test('meses adquiridos preservam o calendário de São Paulo na virada UTC e no ano bissexto', () => {
    expect(addCalendarMonths('2027-03-01T01:00:00.123Z', 12)).toBe('2028-02-29T01:00:00.123Z')
    expect(addCalendarMonths('2028-03-01T01:00:00.123Z', 12)).toBe('2029-03-01T01:00:00.123Z')
  })

  function annualCommand() {
    return {
      operationId: randomUUID(),
      orderId: randomUUID(),
      componentId: annualLibrary.id,
      generation: 1,
      snapshotSha256: 'a'.repeat(64),
      component: annualLibrary,
      parentComponent: null,
      beneficiary: { kind: 'family', familyId: randomUUID() },
      fundedAt,
      period: { startsAt: fundedAt, endsAt: '2027-12-01T12:05:00.000Z' },
    }
  }

  test('componente da compra não pode gerar uma fonte identificada por outro componente', () => {
    const command = annualCommand()
    expect(ComponentFulfillmentCommandSchema.safeParse(command).success).toBe(true)
    expect(
      ComponentFulfillmentCommandSchema.safeParse({ ...command, componentId: randomUUID() })
        .success,
    ).toBe(false)
  })

  test('biblioteca anual recusa vigência ilimitada, mensal ou início diferente do adquirido', () => {
    const command = annualCommand()
    for (const period of [
      { startsAt: fundedAt, endsAt: null },
      { startsAt: fundedAt, endsAt: '2027-01-01T12:05:00.000Z' },
      { startsAt: '2026-12-02T12:05:00.000Z', endsAt: command.period.endsAt },
    ])
      expect(ComponentFulfillmentCommandSchema.safeParse({ ...command, period }).success).toBe(
        false,
      )
  })

  test('ciclo recorrente não pode ser uma licença sem término', () => {
    const command = {
      ...annualCommand(),
      component: monthlyPlan,
      componentId: monthlyPlan.id,
      period: { startsAt: fundedAt, endsAt: null },
    }
    expect(ComponentFulfillmentCommandSchema.safeParse(command).success).toBe(false)
  })

  test('período agendado fica vinculado à aquisição congelada', () => {
    const startsAt = '2027-02-01T12:05:00.000Z',
      endsAt = '2028-02-01T12:05:00.000Z',
      component = PurchasedOfferComponentSchema.parse(
        base({ acquisition: { kind: 'scheduled_license', startsAt, endsAt } }),
      ),
      command = {
        ...annualCommand(),
        component,
        componentId: component.id,
        period: { startsAt, endsAt },
      }
    expect(ComponentFulfillmentCommandSchema.safeParse(command).success).toBe(true)
    expect(
      ComponentFulfillmentCommandSchema.safeParse({ ...command, period: annualCommand().period })
        .success,
    ).toBe(false)
  })

  test('recorrência agrupa só o mesmo acordo e frequência; anual e oficina ficam avulsos', () => {
    const groups = fundingGroups([monthlyPlan, annualLibrary, workshop])
    expect(groups.recurring).toEqual([
      {
        agreementRef: agreement,
        intervalMonths: 1,
        componentIds: [monthlyPlan.id],
        amountCents: 9700,
      },
    ])
    expect(groups.oneTime.map((item) => item.componentId)).toEqual([annualLibrary.id, workshop.id])
  })

  test('crédito só financia avulsos, sem mudar preço; passar do avulso é recusado', () => {
    const priced = quote([monthlyPlan, annualLibrary, workshop])
    const oneTime = new Set([annualLibrary.id, workshop.id])
    const withCredit = applyCreditToQuote(priced, oneTime, 20000)
    expect(withCredit.saleTotalCents).toBe(priced.saleTotalCents)
    expect(withCredit.appliedCreditCents).toBe(20000)
    expect(withCredit.lines.map((line) => line.creditAppliedCents)).toEqual([0, 19900, 100])
    expect(withCredit.lines.map((line) => line.netCents)).toEqual(
      priced.lines.map((line) => line.netCents),
    )
    expect(() => applyCreditToQuote(priced, oneTime, 30000)).toThrow('avulsos')
    const onlyLibrary = quote([annualLibrary])
    const full = applyCreditToQuote(onlyLibrary, new Set([annualLibrary.id]), 19900)
    expect(full.newMoneyChargedCents).toBe(0)
  })

  test('crédito do curso abate só a base: R$ 197 numa base de R$ 297 deixa R$ 100', () => {
    const plan = { ...monthlyPlan, grossCents: 29700, netCents: 29700 }
    const priced = quote([plan, annualLibrary, workshop])
    const credited = applyCourseCreditToBase(priced, plan.id, 19700)
    expect(credited.lines.map((line) => line.creditAppliedCents)).toEqual([19700, 0, 0])
    expect(credited.lines[0]?.newMoneyCents).toBe(10000)
    expect(credited.saleTotalCents).toBe(priced.saleTotalCents)
    expect(credited.newMoneyChargedCents).toBe(priced.saleTotalCents - 19700)
    expect(applyCourseCreditToBase(priced, plan.id, 29700).lines[0]?.newMoneyCents).toBe(0)
    expect(() => applyCourseCreditToBase(priced, plan.id, 29701)).toThrow('base')
    expect(() => applyCourseCreditToBase(priced, randomUUID(), 100)).toThrow('base')
    expect(() => applyCourseCreditToBase(priced, plan.id, -1)).toThrow('inválido')
  })

  test('financiamento confirmado exige data; evento confere crédito + dinheiro novo', () => {
    const allocation = {
      id: randomUUID(),
      orderId: randomUUID(),
      componentId: randomUUID(),
      source: { kind: 'credit', creditApplicationId: randomUUID() },
      amountCents: 100,
      state: 'confirmed',
      confirmedAt: null,
    }
    expect(FundingAllocationSchema.safeParse(allocation).success).toBe(false)
    expect(
      FundingAllocationSchema.safeParse({ ...allocation, confirmedAt: fundedAt }).success,
    ).toBe(true)
    const event = {
      type: 'order.component_funding.confirmed.v1',
      orderId: randomUUID(),
      componentId: randomUUID(),
      fundingAllocationIds: [randomUUID()],
      saleTotalCents: 19900,
      appliedCreditCents: 19900,
      newMoneyCents: 0,
      confirmedAt: fundedAt,
    }
    expect(OrderComponentFundingConfirmedV1Schema.safeParse(event).success).toBe(true)
    expect(
      OrderComponentFundingConfirmedV1Schema.safeParse({ ...event, newMoneyCents: 1 }).success,
    ).toBe(false)
  })

  test('comando de entrega exige o principal do mesmo pedido para o perfil extra', () => {
    const extra = PurchasedOfferComponentSchema.parse(
      base({
        description: 'Perfil extra',
        grossCents: 3990,
        netCents: 3990,
        delivery: {
          kind: 'family_profile_extension',
          parent: { kind: 'purchase_component', componentId: monthlyPlan.id },
          additionalProfiles: 1,
          allocation: { kind: 'pending_selection' },
        },
        duration: { kind: 'billing_cycle', intervalMonths: 1 },
        billingAgreementRef: agreement,
        autoRenew: true,
      }),
    )
    const command = {
      operationId: randomUUID(),
      orderId: randomUUID(),
      componentId: extra.id,
      generation: 1,
      snapshotSha256: 'b'.repeat(64),
      component: extra,
      parentComponent: null,
      beneficiary: { kind: 'family', familyId: randomUUID() },
      fundedAt,
      period: { startsAt: fundedAt, endsAt: '2027-01-01T12:05:00.000Z' },
    }
    expect(ComponentFulfillmentCommandSchema.safeParse(command).success).toBe(false)
    expect(
      ComponentFulfillmentCommandSchema.safeParse({ ...command, parentComponent: annualLibrary })
        .success,
    ).toBe(false)
    expect(
      ComponentFulfillmentCommandSchema.safeParse({ ...command, parentComponent: monthlyPlan })
        .success,
    ).toBe(true)
  })

  test('entrega congelada vem dos benefícios cotados; o que depende de outra etapa é recusado', () => {
    const none = {
      familyProfileCapacity: 0,
      libraryProfileCapacity: 0,
      additionalProfileCapacity: 0,
      journey: false,
      globalCommunity: false,
      freeTools: false,
      game: false,
      library: null,
      includesNewLibraryPublications: false,
      digitalCatalog: false,
    } as const
    const plan = { ...none, familyProfileCapacity: 2, journey: true, freeTools: true, game: true }
    expect(
      benefitDelivery({ benefits: plan, quantity: 1, libraryId: null, parentComponentId: null }),
    ).toEqual({
      kind: 'resource_access',
      resources: [
        { kind: 'journey', audience: 'kids' },
        { kind: 'free_tool', tool: 'studio' },
        { kind: 'free_tool', tool: 'pinta' },
        { kind: 'free_tool', tool: 'molda' },
        { kind: 'free_tool', tool: 'pensa' },
        { kind: 'arquipelago', worldRef: 'vagalume' },
      ],
      actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
      profileCapacity: 2,
    })
    const library = {
      ...none,
      libraryProfileCapacity: 2,
      library: 'school',
      includesNewLibraryPublications: true,
    } as const
    const libraryId = randomUUID()
    expect(
      benefitDelivery({ benefits: library, quantity: 2, libraryId, parentComponentId: null }),
    ).toMatchObject({
      resources: [{ kind: 'activity_library', libraryId, catalogAudience: 'family' }],
      profileCapacity: 4,
    })
    expect(() =>
      benefitDelivery({ benefits: library, quantity: 1, libraryId: null, parentComponentId: null }),
    ).toThrow(BenefitDeliveryError)
    const extra = { ...none, additionalProfileCapacity: 1 }
    expect(() =>
      benefitDelivery({ benefits: extra, quantity: 1, libraryId: null, parentComponentId: null }),
    ).toThrow(BenefitDeliveryError)
    expect(
      benefitDelivery({
        benefits: extra,
        quantity: 2,
        libraryId: null,
        parentComponentId: monthlyPlan.id,
      }),
    ).toEqual({
      kind: 'family_profile_extension',
      parent: { kind: 'purchase_component', componentId: monthlyPlan.id },
      additionalProfiles: 2,
      allocation: { kind: 'pending_selection' },
    })
    expect(() =>
      benefitDelivery({ benefits: none, quantity: 1, libraryId: null, parentComponentId: null }),
    ).toThrow(BenefitDeliveryError)
    const familyPackage = { ...plan, globalCommunity: true, digitalCatalog: true }
    expect(
      benefitDelivery({
        benefits: familyPackage,
        quantity: 1,
        libraryId: null,
        parentComponentId: null,
      }),
    ).toMatchObject({
      resources: expect.arrayContaining([{ kind: 'digital_catalog', audience: 'family' }]),
      profileCapacity: 2,
    })
  })

  test('proposta Família: criança extra numa base vigente termina com ela', () => {
    const extra = {
      familyProfileCapacity: 0,
      libraryProfileCapacity: 0,
      additionalProfileCapacity: 1,
      journey: false,
      globalCommunity: false,
      freeTools: false,
      game: false,
      library: null,
      includesNewLibraryPublications: false,
      digitalCatalog: false,
    } as const
    const licenseId = randomUUID()
    const delivery = benefitDelivery({
      benefits: extra,
      quantity: 1,
      libraryId: null,
      parentComponentId: null,
      existingLicense: { licenseId, licenseVersion: 3 },
    })
    expect(delivery).toEqual({
      kind: 'family_profile_extension',
      parent: { kind: 'existing_family_license', licenseId, expectedLicenseVersion: 3 },
      additionalProfiles: 1,
      allocation: { kind: 'pending_selection' },
    })
    expect(() =>
      benefitDelivery({
        benefits: extra,
        quantity: 1,
        libraryId: null,
        parentComponentId: monthlyPlan.id,
        existingLicense: { licenseId, licenseVersion: 3 },
      }),
    ).toThrow(BenefitDeliveryError)
    const endsAt = '2027-05-30T03:00:00.000Z'
    const coTermed = base({
      grossCents: 53900,
      discountCents: 27319,
      netCents: 26581,
      delivery,
      duration: {
        kind: 'co_termed',
        parentComponentId: licenseId,
        parentContractVersion: 3,
        endsAt,
      },
    })
    const parsed = PurchasedOfferComponentSchema.parse(coTermed)
    expect(componentPeriod(parsed, fundedAt, null)).toEqual({ startsAt: fundedAt, endsAt })
    expect(fundingGroups([parsed]).oneTime).toEqual([
      { componentId: parsed.id, amountCents: 26581 },
    ])
    // Fim próprio, outra licença ou outra versão da base: o extra não acompanha a base.
    for (const duration of [
      { kind: 'calendar_months', months: 12 },
      { kind: 'co_termed', parentComponentId: randomUUID(), parentContractVersion: 3, endsAt },
      { kind: 'co_termed', parentComponentId: licenseId, parentContractVersion: 4, endsAt },
    ] as const)
      expect(PurchasedOfferComponentSchema.safeParse({ ...coTermed, duration }).success).toBe(false)
    const command = ComponentFulfillmentCommandSchema.safeParse({
      operationId: randomUUID(),
      orderId: randomUUID(),
      componentId: parsed.id,
      generation: 1,
      snapshotSha256: 'b'.repeat(64),
      component: parsed,
      parentComponent: null,
      beneficiary: { kind: 'family', familyId: randomUUID() },
      fundedAt,
      period: { startsAt: fundedAt, endsAt },
    })
    expect(command.success).toBe(true)
  })
})
