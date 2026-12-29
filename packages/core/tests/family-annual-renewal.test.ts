import { describe, expect, test } from 'bun:test'
import {
  FAMILY_QUOTE_ELIGIBILITY_POLICY,
  type FamilyPlanBase,
  FamilyPricingQuoteSchema,
  familyAnnualNoticeDue,
  familyAnnualRenewal,
} from '../src/family-commerce'

// Proposta Família, "Plano de 12 meses": aviso 30 e 7 dias antes do fim, com novo aceite para
// renovar. A renovação abre no primeiro aviso, começa no fim do período atual e dura 12 meses.
const licenseId = '00000000-0000-4000-8000-0000000000a1'
const END = '2027-01-15T15:00:00.000Z'
const NEXT_END = '2028-01-15T15:00:00.000Z'
const base: FamilyPlanBase = {
  licenseId,
  licenseVersion: 1,
  pricingMode: 'one_time',
  periodStart: '2026-01-15T15:00:00.000Z',
  periodEnd: END,
  extraProfiles: 0,
  renewed: false,
}

describe('régua da renovação do plano de 12 meses', () => {
  test('abre 30 dias civis antes do fim e fecha no dia do fim', () => {
    expect(familyAnnualRenewal(base, '2026-12-15T12:00:00.000Z')).toEqual({
      state: 'not_yet',
      opensOn: '2026-12-16',
    })
    expect(familyAnnualRenewal(base, '2026-12-16T03:00:00.000Z')).toEqual({
      state: 'open',
      startsAt: END,
      endsAt: NEXT_END,
    })
    expect(familyAnnualRenewal(base, '2027-01-14T23:00:00.000Z').state).toBe('open')
    expect(familyAnnualRenewal(base, '2027-01-15T12:00:00.000Z').state).toBe('ended')
  })

  test('mensal não renova assim; já renovada ou sem a informação não abre de novo', () => {
    const now = '2027-01-01T12:00:00.000Z'
    expect(familyAnnualRenewal({ ...base, pricingMode: 'subscription' }, now).state).toBe(
      'not_annual',
    )
    expect(familyAnnualRenewal({ ...base, renewed: true }, now).state).toBe('renewed')
    const { renewed: _renewed, ...historical } = base
    expect(familyAnnualRenewal(historical, now).state).toBe('renewed')
  })
})

describe('avisos de 30 e 7 dias antes do fim', () => {
  const due = (now: string, sent: number[] = []) =>
    familyAnnualNoticeDue({ periodEnd: END, now, sent })

  test('o de 30 dias abre com a renovação e o de 7 dias uma semana antes do fim', () => {
    expect(due('2026-12-15T12:00:00.000Z')).toBeNull()
    expect(due('2026-12-16T03:00:00.000Z')).toBe(30)
    expect(due('2027-01-07T12:00:00.000Z', [30])).toBeNull()
    expect(due('2027-01-08T12:00:00.000Z', [30])).toBe(7)
    expect(due('2027-01-10T12:00:00.000Z', [30, 7])).toBeNull()
  })

  test('aviso perdido não sai atrasado depois do seguinte; nada no dia do fim', () => {
    expect(due('2027-01-10T12:00:00.000Z')).toBe(7)
    expect(due('2026-12-20T12:00:00.000Z')).toBe(30)
    expect(due('2027-01-15T12:00:00.000Z')).toBeNull()
    expect(due('2027-01-16T12:00:00.000Z')).toBeNull()
  })
})

const componentId = '00000000-0000-4000-8000-000000000001'
const extraId = '00000000-0000-4000-8000-000000000009'
const quotedAt = '2027-01-01T12:00:00.000Z'
const terms = {
  version: 'termos-v1',
  sha256: 'a'.repeat(64),
  documentUrl: 'https://termos.example.invalid/v1',
}
const planBenefits = {
  familyProfileCapacity: 2,
  libraryProfileCapacity: 0,
  additionalProfileCapacity: 0,
  journey: true,
  globalCommunity: true,
  freeTools: true,
  game: true,
  library: null,
  includesNewLibraryPublications: false,
  digitalCatalog: true,
}
const extraBenefits = {
  ...planBenefits,
  familyProfileCapacity: 0,
  additionalProfileCapacity: 1,
  journey: false,
  globalCommunity: false,
  freeTools: false,
  game: false,
  digitalCatalog: false,
}

function line(id: string, cents: number) {
  return {
    componentId: id,
    priceScheduleId: '00000000-0000-4000-8000-000000000004',
    priceScheduleVersion: 1,
    qualifyingQuantity: 1,
    billableQuantity: 1,
    quantityBasis: {
      kind: 'purchase_selection',
      operationId: '00000000-0000-4000-8000-000000000003',
    },
    blocks: [{ from: 1, through: 1, quantity: 1, unitPriceCents: cents, subtotalCents: cents }],
    grossCents: cents,
    discountCents: 0,
    netCents: cents,
    creditAppliedCents: 0,
    newMoneyCents: cents,
  }
}

function component(id: string, overrides: Record<string, unknown>) {
  return {
    componentId: id,
    priceRevisionId: '00000000-0000-4000-8000-000000000005',
    productId: '00000000-0000-4000-8000-000000000006',
    offerId: '00000000-0000-4000-8000-000000000007',
    offerRevision: 1,
    priceSourceSha256: 'b'.repeat(64),
    description: 'Assinatura familiar por 12 meses',
    unit: 'family_contract',
    benefits: planBenefits,
    quantity: 1,
    pricingMode: 'one_time',
    billingIntervalMonths: null,
    accessPolicy: { mode: 'fixed', months: 12 },
    autoRenew: false,
    terms,
    renewal: { kind: 'none' },
    guaranteeDays: 7,
    paymentMethods: ['pix', 'card'],
    installmentsMax: 1,
    ...overrides,
  }
}

function renewalQuote(
  renewsLicense: Record<string, unknown> | undefined,
  options: { planBase?: Record<string, unknown>; extra?: Record<string, unknown> | null } = {},
) {
  const components = [component(componentId, renewsLicense ? { renewsLicense } : {})]
  const lines = [line(componentId, 319000)]
  if (options.extra !== null && options.extra !== undefined) {
    components.push(
      component(extraId, {
        description: 'Criança extra por 12 meses',
        unit: 'additional_profile',
        benefits: extraBenefits,
        ...options.extra,
      }),
    )
    lines.push(line(extraId, 53900))
  }
  const total = lines.reduce((sum, item) => sum + item.netCents, 0)
  return {
    checkoutContextId: '00000000-0000-4000-8000-000000000002',
    eligibility: {
      policyVersion: FAMILY_QUOTE_ELIGIBILITY_POLICY,
      coverage: {
        asOf: '2027-01-01T11:59:00.000Z',
        activeFamilyPlan: {
          base: { ...base, ...options.planBase },
          includesGame: true,
          includesFreeTools: true,
          includesDigitalCatalog: true,
        },
        admittedProfiles: 2,
        gameCoveredProfiles: 2,
        freeToolsCoveredProfiles: 2,
        libraries: [],
      },
    },
    snapshot: {
      id: '00000000-0000-4000-8000-000000000003',
      quotedAt,
      expiresAt: '2027-01-01T12:15:00.000Z',
      currency: 'BRL',
      lines,
      saleTotalCents: total,
      appliedCreditCents: 0,
      newMoneyChargedCents: total,
      acceptedTermsVersion: 'checkout-v1',
    },
    components,
  }
}

const renews = { licenseId, licenseVersion: 1, startsAt: END, endsAt: NEXT_END }
const valid = (quote: unknown) => FamilyPricingQuoteSchema.safeParse(quote).success

describe('cotação da renovação com novo aceite', () => {
  test('a base de 12 meses renova a base vigente, do fim dela por mais 12 meses', () => {
    expect(valid(renewalQuote(renews))).toBe(true)
  })

  test('recusa outra base, outra versão, período diferente, renovada ou fora da janela', () => {
    expect(valid(renewalQuote({ ...renews, licenseVersion: 2 }))).toBe(false)
    expect(valid(renewalQuote({ ...renews, licenseId: extraId }))).toBe(false)
    expect(valid(renewalQuote({ ...renews, startsAt: quotedAt }))).toBe(false)
    expect(valid(renewalQuote({ ...renews, endsAt: '2028-01-16T15:00:00.000Z' }))).toBe(false)
    expect(valid(renewalQuote(renews, { planBase: { renewed: true } }))).toBe(false)
    expect(
      valid(
        renewalQuote(
          { ...renews, startsAt: '2027-03-15T15:00:00.000Z', endsAt: '2028-03-15T15:00:00.000Z' },
          { planBase: { periodEnd: '2027-03-15T15:00:00.000Z' } },
        ),
      ),
    ).toBe(false)
  })

  test('só a base de 12 meses renova assim', () => {
    const monthly = renewalQuote(renews)
    monthly.components[0] = component(componentId, {
      renewsLicense: renews,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      accessPolicy: { mode: 'billing_cycle' },
      autoRenew: true,
      renewal: { kind: 'automatic_cycle', intervalMonths: 1, terms, priceIncreaseNoticeDays: 30 },
      paymentMethods: ['card'],
    })
    expect(valid(monthly)).toBe(false)
  })

  test('a criança extra entra no período novo sem proporcionalidade', () => {
    expect(valid(renewalQuote(renews, { extra: {} }))).toBe(true)
    // Sem renovação, extra num plano vigente continua exigindo o término da base.
    expect(valid(renewalQuote(undefined, { extra: {} }))).toBe(false)
  })
})
