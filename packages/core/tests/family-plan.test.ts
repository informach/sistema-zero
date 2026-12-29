import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { MAX_EXTRA_PROFILES_PER_ACCOUNT as COMMERCE_MAX_EXTRA_PROFILES } from '../src/commerce'
import {
  CODE_PLAN_EARLY_RENEWAL_DAYS,
  courtesyPlanEnding,
  EXTRA_PROFILE_OFFER_SLUG,
  type FamilyPlanAccessItem,
  type FamilyPlanCurrent,
  type FamilyPlanOfferSummary,
  type FamilyPlanSubscriptionFacts,
  familyPlanRank,
  isExtraProfileOffer,
  MAX_EXTRA_PROFILES_PER_ACCOUNT,
  OLD_PLAN_CANCEL_STATES,
  PLAN_CHANGE_EXPIRES_AFTER_DAYS,
  PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS,
  PLAN_CHANGE_OPEN_STATUSES,
  PLAN_CHANGE_REMINDER_AFTER_DAYS,
  PLAN_CHANGE_RENEWAL_MARGIN_DAYS,
  PLAN_CHANGE_STATUSES,
  PLAN_TARGET_MODES,
  PLAN_TARGET_REASONS,
  type PlanTargetQuote,
  planChangeCredit,
  planTargetQuote,
  resolveFamilyPlanCurrent,
} from '../src/family-plan'
import {
  CODE_PLAN_PRODUCT_SKU,
  COMMUNITY_KIDS_PRODUCT_SKU,
  type FamilyPlanProductSku,
  isFamilyPlanProductSku,
} from '../src/family-tier'

// ── As ofertas do grupo (o seed do catálogo do lote 13) ──────────────────────────────────────

const C_M: FamilyPlanOfferSummary = {
  id: '20000000-0000-4000-8000-0000000000c1',
  slug: 'plano-familia-codigo-mensal',
  name: 'Plano da família pelo código · Assinatura mensal',
  productSku: CODE_PLAN_PRODUCT_SKU,
  priceCents: 6990,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  accessDurationValue: null,
  accessDurationUnit: null,
  paymentMethods: ['card'],
  guaranteeDays: 7,
}
const C_6: FamilyPlanOfferSummary = {
  id: '20000000-0000-4000-8000-0000000000c6',
  slug: 'plano-familia-codigo-6-meses',
  name: 'Plano da família pelo código · 6 meses',
  productSku: CODE_PLAN_PRODUCT_SKU,
  priceCents: 39900,
  pricingMode: 'one_time',
  billingIntervalMonths: null,
  accessDurationValue: 6,
  accessDurationUnit: 'months',
  paymentMethods: ['pix'],
  guaranteeDays: 7,
}
const K_M: FamilyPlanOfferSummary = {
  id: '20000000-0000-4000-8000-0000000000a1',
  slug: 'comunidade-dos-criadores-mensal',
  name: 'Comunidade dos Criadores · Assinatura mensal',
  productSku: COMMUNITY_KIDS_PRODUCT_SKU,
  priceCents: 9700,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  accessDurationValue: null,
  accessDurationUnit: null,
  paymentMethods: null,
  guaranteeDays: 7,
}
const K_A: FamilyPlanOfferSummary = {
  id: '20000000-0000-4000-8000-0000000000a2',
  slug: 'comunidade-dos-criadores-anual',
  name: 'Comunidade dos Criadores · Assinatura anual',
  productSku: COMMUNITY_KIDS_PRODUCT_SKU,
  priceCents: 97000,
  pricingMode: 'subscription',
  billingIntervalMonths: 12,
  accessDurationValue: null,
  accessDurationUnit: null,
  paymentMethods: null,
  guaranteeDays: 7,
}
/** A anual da Comunidade aceita os dois meios: a cotação do Pix é a mesma oferta só com o Pix. */
const K_A_PIX: FamilyPlanOfferSummary = { ...K_A, paymentMethods: ['pix'] }
const PE_ID = '20000000-0000-4000-8000-0000000000e1'
const COURSE_OFFER_ID = '20000000-0000-4000-8000-0000000000d1'
const GONE_OFFER_ID = '20000000-0000-4000-8000-0000000000d2'

/** Meio-dia (ou outra hora) de um dia civil de São Paulo (UTC−3, sem horário de verão). */
function at(day: string, time = '12:00'): Date {
  return new Date(`${day}T${time}:00-03:00`)
}
const NOW = at('2026-09-03') // o 1º dia do ciclo de 3/9 a 3/10 (o exemplo da B9)
const DAY = /^\d{4}-\d{2}-\d{2}$/

function planSku(offer: FamilyPlanOfferSummary): FamilyPlanProductSku {
  if (!isFamilyPlanProductSku(offer.productSku)) throw new Error('oferta fora do grupo')
  return offer.productSku
}

type ActivePlan = Extract<FamilyPlanCurrent, { state: 'active' }>
type SubscriptionBilling = Extract<ActivePlan['billing'], { kind: 'subscription' }>

/** O plano atual numa assinatura no cartão, pago de 3/9 a 3/10 e renovando (a mudar por `over`). */
function subscriptionPlan(
  offer: FamilyPlanOfferSummary,
  over: Partial<SubscriptionBilling> = {},
  paidUntil?: string,
): ActivePlan {
  const billing: SubscriptionBilling = {
    kind: 'subscription',
    subscriptionId: '30000000-0000-4000-8000-000000000001',
    renewing: true,
    amountCents: offer.priceCents,
    intervalMonths: offer.billingIntervalMonths ?? 1,
    card: { brand: 'visa', last4: '4321' },
    paidPeriod: { startsAt: '2026-09-03T15:00:00.000Z', endsAt: '2026-10-03T15:00:00.000Z' },
    paidCycle: { paymentId: '40000000-0000-4000-8000-000000000001', amountCents: offer.priceCents },
    nextChargeOn: '2026-10-03',
    overdue: false,
    busy: false,
    ...over,
  }
  return {
    state: 'active',
    sku: planSku(offer),
    offerId: offer.id,
    offerSlug: offer.slug,
    paidUntil: paidUntil ?? billing.paidPeriod?.endsAt ?? '2026-10-03T15:00:00.000Z',
    billing,
  }
}

/** O plano atual pago adiantado (os 6 meses, ou a anual no Pix). */
function oneTimePlan(offer: FamilyPlanOfferSummary, paidUntil: string): ActivePlan {
  return {
    state: 'active',
    sku: planSku(offer),
    offerId: offer.id,
    offerSlug: offer.slug,
    paidUntil,
    billing: { kind: 'one-time', purchasedAt: '2026-09-03T15:00:00.000Z' },
  }
}

function quote(
  current: FamilyPlanCurrent,
  target: FamilyPlanOfferSummary,
  codeEligibility: 'yes' | 'no' | 'unknown' = 'yes',
  now: Date = NOW,
): PlanTargetQuote {
  return planTargetQuote({ now, current, target, codeEligibility })
}

// ── Constantes, listas e o subpath sem zod ──────────────────────────────────────────────────

describe('lote 15: constantes e listas do plano da família', () => {
  test('os números do contrato', () => {
    expect(PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS).toBe(300)
    expect(PLAN_CHANGE_RENEWAL_MARGIN_DAYS).toBe(2)
    expect(CODE_PLAN_EARLY_RENEWAL_DAYS).toBe(30)
    expect(PLAN_CHANGE_REMINDER_AFTER_DAYS).toBe(2)
    expect(PLAN_CHANGE_EXPIRES_AFTER_DAYS).toBe(30)
    expect(EXTRA_PROFILE_OFFER_SLUG).toBe('perfil-extra-mensal')
    expect(MAX_EXTRA_PROFILES_PER_ACCOUNT).toBe(3)
    // O commerce reexporta o mesmo número (a vaga da origem `extra-profile`).
    expect(COMMERCE_MAX_EXTRA_PROFILES).toBe(MAX_EXTRA_PROFILES_PER_ACCOUNT)
  })

  test('as listas que viram CHECK no funil, sem repetir', () => {
    expect([...PLAN_CHANGE_STATUSES]).toEqual([
      'scheduling',
      'scheduled',
      'paying',
      'completed',
      'canceled',
      'expired',
    ])
    expect([...PLAN_CHANGE_OPEN_STATUSES]).toEqual(['scheduling', 'scheduled', 'paying'])
    for (const status of PLAN_CHANGE_OPEN_STATUSES)
      expect((PLAN_CHANGE_STATUSES as readonly string[]).includes(status)).toBe(true)
    expect([...OLD_PLAN_CANCEL_STATES]).toEqual([
      'not-needed',
      'pending',
      'requested',
      'confirmed',
      'failed',
    ])
    expect([...PLAN_TARGET_MODES]).toEqual([
      'purchase',
      'now',
      'scheduled',
      'renew-early',
      'not-allowed',
    ])
    expect(PLAN_TARGET_REASONS).toHaveLength(17)
    const lists: readonly (readonly string[])[] = [
      PLAN_CHANGE_STATUSES,
      OLD_PLAN_CANCEL_STATES,
      PLAN_TARGET_MODES,
      PLAN_TARGET_REASONS,
    ]
    for (const list of lists) expect(new Set(list).size).toBe(list.length)
  })

  test('isExtraProfileOffer pelo SKU do produto; familyPlanRank: código 1, Comunidade 2', () => {
    expect(isExtraProfileOffer({ product: { sku: 'perfil-extra' } })).toBe(true)
    expect(isExtraProfileOffer({ product: { sku: CODE_PLAN_PRODUCT_SKU } })).toBe(false)
    expect(isExtraProfileOffer({ product: { sku: COMMUNITY_KIDS_PRODUCT_SKU } })).toBe(false)
    expect(isExtraProfileOffer({ product: { sku: 'perfil-extra-mensal' } })).toBe(false)
    expect(familyPlanRank(CODE_PLAN_PRODUCT_SKU)).toBe(1)
    expect(familyPlanRank(COMMUNITY_KIDS_PRODUCT_SKU)).toBe(2)
  })

  test('o subpath não importa zod nem o commerce (o navegador importa valores dele)', () => {
    const source = readFileSync(new URL('../src/family-plan/index.ts', import.meta.url), 'utf8')
    const imports = [...source.matchAll(/from '([^']+)'/g)].map((match) => match[1])
    expect(imports.sort()).toEqual(['../family-tier', '../time'])
    expect(source.includes("'zod'")).toBe(false)
  })
})

// ── O crédito (seção 3.3) ───────────────────────────────────────────────────────────────────

describe('planChangeCredit: proporcional aos dias, sobre o valor pago, a favor da família', () => {
  const SEPT = {
    periodStartsAt: '2026-09-03T15:00:00.000Z',
    periodEndsAt: '2026-10-03T15:00:00.000Z',
  }

  test('o exemplo da B9: troca no 1º dia do ciclo, R$ 97 − R$ 69,90 = R$ 27,10', () => {
    const credit = planChangeCredit({ paidCents: 6990, ...SEPT, now: NOW })
    expect(credit).toEqual({ totalDays: 30, remainingDays: 30, creditCents: 6990 })
    expect(K_M.priceCents - credit.creditCents).toBe(2710)
  })

  test('meio do ciclo arredonda para CIMA nos ciclos de 31, 30 e 28 dias', () => {
    // 31 dias (3/10 a 3/11), faltando 7: 6990 × 7 ÷ 31 = 1578,39 → 1579.
    expect(
      planChangeCredit({
        paidCents: 6990,
        periodStartsAt: '2026-10-03T15:00:00.000Z',
        periodEndsAt: '2026-11-03T15:00:00.000Z',
        now: at('2026-10-27'),
      }),
    ).toEqual({ totalDays: 31, remainingDays: 7, creditCents: 1579 })
    // 30 dias, faltando 13: 9700 × 13 ÷ 30 = 4203,33 → 4204.
    expect(planChangeCredit({ paidCents: 9700, ...SEPT, now: at('2026-09-20') })).toEqual({
      totalDays: 30,
      remainingDays: 13,
      creditCents: 4204,
    })
    // 28 dias (3/2 a 3/3 de 2027), faltando 5: 6990 × 5 ÷ 28 = 1248,21 → 1249.
    expect(
      planChangeCredit({
        paidCents: 6990,
        periodStartsAt: '2027-02-03T15:00:00.000Z',
        periodEndsAt: '2027-03-03T15:00:00.000Z',
        now: at('2027-02-26'),
      }),
    ).toEqual({ totalDays: 28, remainingDays: 5, creditCents: 1249 })
    // Divisão exata não ganha centavo a mais: 6990 × 15 ÷ 30 = 3495.
    expect(planChangeCredit({ paidCents: 6990, ...SEPT, now: at('2026-09-18') }).creditCents).toBe(
      3495,
    )
  })

  test('o valor pago com cupom entra pelo valor pago, nunca pelo preço de tabela', () => {
    // 5592 (cupom de 20% sobre 6990), faltando 13 de 30: 2423,2 → 2424.
    expect(planChangeCredit({ paidCents: 5592, ...SEPT, now: at('2026-09-20') }).creditCents).toBe(
      2424,
    )
  })

  test('crédito zero no dia do fim e depois dele; nunca maior que o valor pago', () => {
    expect(planChangeCredit({ paidCents: 6990, ...SEPT, now: at('2026-10-03', '20:00') })).toEqual({
      totalDays: 30,
      remainingDays: 0,
      creditCents: 0,
    })
    expect(planChangeCredit({ paidCents: 6990, ...SEPT, now: at('2026-10-10') }).creditCents).toBe(
      0,
    )
    // Antes de o período começar, os dias que faltam passam do total: o crédito para no valor pago.
    const early = planChangeCredit({ paidCents: 6990, ...SEPT, now: at('2026-09-01') })
    expect(early.remainingDays).toBe(32)
    expect(early.creditCents).toBe(6990)
    // Valor pago zero (ciclo todo coberto por crédito de outra troca): crédito zero.
    expect(planChangeCredit({ paidCents: 0, ...SEPT, now: at('2026-09-10') }).creditCents).toBe(0)
  })

  test('a virada da meia-noite de São Paulo, não a de UTC, muda o dia', () => {
    // 2h59 UTC de 18/9 ainda é 17/9 em São Paulo: faltam 16 dias (6990 × 16 ÷ 30 = 3728).
    expect(
      planChangeCredit({ paidCents: 6990, ...SEPT, now: new Date('2026-09-18T02:59:59.999Z') }),
    ).toEqual({ totalDays: 30, remainingDays: 16, creditCents: 3728 })
    expect(
      planChangeCredit({ paidCents: 6990, ...SEPT, now: new Date('2026-09-18T03:00:00.000Z') }),
    ).toEqual({ totalDays: 30, remainingDays: 15, creditCents: 3495 })
    // As pontas do período também contam pelo dia de São Paulo (23h30 de 3/9 = 2h30 UTC de 4/9).
    expect(
      planChangeCredit({
        paidCents: 6990,
        periodStartsAt: '2026-09-04T02:30:00.000Z',
        periodEndsAt: '2026-10-04T02:30:00.000Z',
        now: NOW,
      }),
    ).toEqual({ totalDays: 30, remainingDays: 30, creditCents: 6990 })
  })

  test('período de um dia só conta como 1 dia', () => {
    expect(
      planChangeCredit({
        paidCents: 1000,
        periodStartsAt: '2026-09-03T12:00:00.000Z',
        periodEndsAt: '2026-09-03T20:00:00.000Z',
        now: at('2026-09-02'),
      }),
    ).toEqual({ totalDays: 1, remainingDays: 1, creditCents: 1000 })
  })

  test('período ou valor inválido não inventa crédito: lança', () => {
    const now = NOW
    for (const input of [
      { paidCents: 6990, periodStartsAt: 'ontem', periodEndsAt: SEPT.periodEndsAt, now },
      { paidCents: 6990, periodStartsAt: SEPT.periodStartsAt, periodEndsAt: '2026-02-31', now },
      {
        paidCents: 6990,
        periodStartsAt: SEPT.periodEndsAt,
        periodEndsAt: SEPT.periodStartsAt,
        now,
      },
      { paidCents: -1, ...SEPT, now },
      { paidCents: 69.9, ...SEPT, now },
      { paidCents: 6990, ...SEPT, now: new Date('não é data') },
    ])
      expect(() => planChangeCredit(input)).toThrow(RangeError)
  })
})

// ── A régua (seção 3.4) ─────────────────────────────────────────────────────────────────────

describe('planTargetQuote: cada linha da régua da seção 3.4', () => {
  const rows: {
    row: string
    current: FamilyPlanCurrent
    target: FamilyPlanOfferSummary
    eligibility?: 'yes' | 'no' | 'unknown'
    now?: Date
    expected: Partial<PlanTargetQuote>
  }[] = [
    {
      row: '1. estado unknown',
      current: { state: 'unknown' },
      target: K_M,
      expected: { mode: 'not-allowed', reason: 'unknown' },
    },
    {
      row: '2. plano pelo código sem elegibilidade',
      current: { state: 'none' },
      target: C_M,
      eligibility: 'no',
      expected: { mode: 'not-allowed', reason: 'not-eligible' },
    },
    {
      row: '2. plano pelo código com elegibilidade desconhecida',
      current: { state: 'none' },
      target: C_6,
      eligibility: 'unknown',
      expected: { mode: 'not-allowed', reason: 'eligibility-unknown' },
    },
    {
      row: '3. sem plano: compra comum (Comunidade)',
      current: { state: 'none' },
      target: K_M,
      eligibility: 'no',
      expected: { mode: 'purchase', reason: null },
    },
    {
      row: '3. sem plano: compra comum (plano pelo código, elegível)',
      current: { state: 'none' },
      target: C_6,
      expected: { mode: 'purchase', reason: null },
    },
    {
      row: '4. plano manual',
      current: { state: 'manual', sku: COMMUNITY_KIDS_PRODUCT_SKU },
      target: K_A,
      expected: { mode: 'not-allowed', reason: 'manual-plan' },
    },
    {
      row: '5. busy',
      current: subscriptionPlan(C_M, { busy: true }),
      target: K_M,
      expected: { mode: 'not-allowed', reason: 'busy' },
    },
    {
      row: '6a. mesma oferta, assinatura renovando',
      current: subscriptionPlan(K_M),
      target: K_M,
      expected: { mode: 'not-allowed', reason: 'same-plan' },
    },
    {
      row: '6b. mesma oferta, cancelada e valendo: volta a assinar com crédito',
      current: subscriptionPlan(C_M, { renewing: false, nextChargeOn: null }),
      target: C_M,
      now: at('2026-09-18'),
      expected: {
        mode: 'now',
        reason: 'reactivate',
        creditCents: 3495,
        firstChargeCents: 3495,
        recurringFrom: '2026-10-18',
        availableOn: null,
      },
    },
    {
      row: '6b. mesma oferta, cancelada e valendo: 1ª cobrança abaixo de R$ 3',
      current: subscriptionPlan(C_M, { renewing: false, nextChargeOn: null }),
      target: C_M,
      expected: {
        mode: 'scheduled',
        reason: 'credit-exceeds',
        availableOn: '2026-10-03',
        creditCents: 0,
        firstChargeCents: null,
      },
    },
    {
      row: '6c. os 6 meses valendo, nos últimos 30 dias: renova antes',
      current: oneTimePlan(C_6, '2027-03-03T15:00:00.000Z'),
      target: C_6,
      now: at('2027-02-01'),
      expected: { mode: 'renew-early', reason: null, startsOn: '2027-03-03', availableOn: null },
    },
    {
      row: '6c. os 6 meses valendo, antes da janela: a renovação abre depois',
      current: oneTimePlan(C_6, '2027-03-03T15:00:00.000Z'),
      target: C_6,
      now: at('2027-01-31'),
      expected: {
        mode: 'not-allowed',
        reason: 'not-yet',
        availableOn: '2027-02-01',
        startsOn: null,
      },
    },
    {
      row: '6d. a anual paga no Pix',
      current: oneTimePlan(K_A, '2027-09-03T15:00:00.000Z'),
      target: K_A,
      expected: { mode: 'not-allowed', reason: 'renew-elsewhere' },
    },
    {
      row: '7. plano atual pago adiantado',
      current: oneTimePlan(C_6, '2027-03-03T15:00:00.000Z'),
      target: K_M,
      expected: { mode: 'scheduled', reason: 'prepaid', availableOn: '2027-03-03' },
    },
    {
      row: '7. a anual no Pix para o plano pelo código',
      current: oneTimePlan(K_A, '2027-09-03T15:00:00.000Z'),
      target: C_M,
      expected: { mode: 'scheduled', reason: 'prepaid', availableOn: '2027-09-03' },
    },
    {
      row: '8. assinatura com cobrança em aberto',
      current: subscriptionPlan(
        C_M,
        {
          overdue: true,
          paidPeriod: { startsAt: '2026-08-03T15:00:00.000Z', endsAt: '2026-09-03T15:00:00.000Z' },
        },
        '2026-09-03T15:00:00.000Z',
      ),
      target: K_M,
      now: at('2026-09-05'),
      expected: { mode: 'scheduled', reason: 'overdue', availableOn: '2026-09-05' },
    },
    {
      row: '9. desce de ordem (R$ 97 → código)',
      current: subscriptionPlan(K_M),
      target: C_M,
      expected: { mode: 'scheduled', reason: 'downgrade', availableOn: '2026-10-03' },
    },
    {
      row: '9. mesma ordem com intervalo menor (anual → mensal)',
      current: subscriptionPlan(K_A, {
        paidPeriod: { startsAt: '2026-09-03T15:00:00.000Z', endsAt: '2027-09-03T15:00:00.000Z' },
      }),
      target: K_M,
      expected: { mode: 'scheduled', reason: 'downgrade', availableOn: '2027-09-03' },
    },
    {
      row: '10. alvo avulso no Pix (os 6 meses)',
      current: subscriptionPlan(C_M),
      target: C_6,
      expected: { mode: 'scheduled', reason: 'pix-target', availableOn: '2026-10-03' },
    },
    {
      row: '10. alvo no Pix (a anual da Comunidade no Pix)',
      current: subscriptionPlan(C_M),
      target: K_A_PIX,
      expected: { mode: 'scheduled', reason: 'pix-target', availableOn: '2026-10-03' },
    },
    {
      row: '11. sobe no cartão: o exemplo da B9',
      current: subscriptionPlan(C_M),
      target: K_M,
      expected: {
        mode: 'now',
        reason: 'upgrade',
        priceCents: 9700,
        creditCents: 6990,
        firstChargeCents: 2710,
        recurringFrom: '2026-10-03',
        availableOn: null,
        startsOn: null,
      },
    },
    {
      row: '11. sobe para a anual no cartão',
      current: subscriptionPlan(C_M),
      target: K_A,
      expected: {
        mode: 'now',
        reason: 'upgrade',
        creditCents: 6990,
        firstChargeCents: 90010,
        recurringFrom: '2027-09-03',
      },
    },
    {
      row: '11. mesma ordem com intervalo maior (mensal → anual)',
      current: subscriptionPlan(K_M),
      target: K_A,
      expected: {
        mode: 'now',
        reason: 'upgrade',
        creditCents: 9700,
        firstChargeCents: 87300,
        recurringFrom: '2027-09-03',
      },
    },
    {
      row: '11. período pago desconhecido',
      current: subscriptionPlan(C_M, { paidPeriod: null }, '2026-10-06T15:00:00.000Z'),
      target: K_M,
      expected: { mode: 'not-allowed', reason: 'period-unknown' },
    },
    {
      row: '11. ciclo pago desconhecido',
      current: subscriptionPlan(C_M, { paidCycle: null }),
      target: K_M,
      expected: { mode: 'not-allowed', reason: 'period-unknown' },
    },
    {
      row: '11. renovando com menos de 2 dias até a próxima cobrança',
      current: subscriptionPlan(C_M),
      target: K_M,
      now: at('2026-10-02'),
      expected: { mode: 'scheduled', reason: 'renewal-close', availableOn: '2026-10-03' },
    },
    {
      row: '11. 1ª cobrança abaixo de R$ 3',
      current: subscriptionPlan(C_M),
      target: { ...K_M, priceCents: 7100 },
      expected: {
        mode: 'scheduled',
        reason: 'credit-exceeds',
        availableOn: '2026-10-03',
        creditCents: 0,
        firstChargeCents: null,
      },
    },
  ]

  for (const { row, current, target, eligibility, now, expected } of rows)
    test(row, () => {
      const result = quote(current, target, eligibility ?? 'yes', now ?? NOW)
      expect(result).toMatchObject({ offerSlug: target.slug, priceCents: target.priceCents })
      expect(result).toMatchObject(expected)
    })

  test('toda cotação: o preço do catálogo, crédito e 1ª cobrança só em now, dias de São Paulo', () => {
    for (const { current, target, eligibility, now } of rows) {
      const result = quote(current, target, eligibility ?? 'yes', now ?? NOW)
      expect(result.priceCents).toBe(target.priceCents)
      if (result.mode === 'now') {
        expect(result.firstChargeCents).toBe(target.priceCents - result.creditCents)
        expect(DAY.test(result.recurringFrom ?? '')).toBe(true)
      } else {
        expect(result.creditCents).toBe(0)
        expect(result.firstChargeCents).toBeNull()
        expect(result.recurringFrom).toBeNull()
      }
      if (result.mode === 'scheduled') expect(DAY.test(result.availableOn ?? '')).toBe(true)
      if (result.mode === 'renew-early') expect(DAY.test(result.startsOn ?? '')).toBe(true)
      else expect(result.startsOn).toBeNull()
      if (result.mode === 'not-allowed' || result.mode === 'purchase')
        expect(result.reason === 'not-yet' || result.availableOn === null).toBe(true)
    }
  })
})

describe('planTargetQuote: a ordem da régua (a primeira linha que casa decide)', () => {
  test('1 antes de 2: estado desconhecido vence a elegibilidade', () => {
    expect(quote({ state: 'unknown' }, C_M, 'no').reason).toBe('unknown')
  })

  test('2 antes de 4 e de 6: sem elegibilidade, nem o manual nem o mesmo plano decidem', () => {
    expect(quote({ state: 'manual', sku: COMMUNITY_KIDS_PRODUCT_SKU }, C_M, 'no').reason).toBe(
      'not-eligible',
    )
    expect(quote(subscriptionPlan(C_M), C_M, 'no').reason).toBe('not-eligible')
    // Sem vínculo, voltar a assinar a mensal cancelada pelo preço do código também não dá.
    expect(quote(subscriptionPlan(C_M, { renewing: false }), C_M, 'unknown').reason).toBe(
      'eligibility-unknown',
    )
  })

  test('5 antes de 6: com operação em andamento, nem o mesmo plano responde', () => {
    expect(quote(subscriptionPlan(K_M, { busy: true }), K_M).reason).toBe('busy')
  })

  test('6 antes de 7: os 6 meses para os 6 meses é renovação, não troca adiantada', () => {
    expect(
      quote(oneTimePlan(C_6, '2027-03-03T15:00:00.000Z'), C_6, 'yes', at('2027-02-20')).mode,
    ).toBe('renew-early')
  })

  test('7 antes de 10: do plano adiantado para o Pix é prepaid', () => {
    expect(quote(oneTimePlan(C_6, '2027-03-03T15:00:00.000Z'), K_A_PIX).reason).toBe('prepaid')
  })

  test('8 antes de 9: cobrança em aberto vence a descida', () => {
    const overdue = subscriptionPlan(
      K_M,
      {
        overdue: true,
        paidPeriod: { startsAt: '2026-08-01T15:00:00.000Z', endsAt: '2026-09-01T15:00:00.000Z' },
      },
      '2026-09-01T15:00:00.000Z',
    )
    expect(quote(overdue, C_M)).toMatchObject({ reason: 'overdue', availableOn: '2026-09-03' })
  })

  test('9 antes de 10: descer para os 6 meses é downgrade, não pix-target', () => {
    expect(quote(subscriptionPlan(K_M), C_6).reason).toBe('downgrade')
    expect(quote(subscriptionPlan(K_A), C_6).reason).toBe('downgrade')
  })

  test('10 antes de 11: subir para a anual no Pix fica para o fim do período', () => {
    expect(quote(subscriptionPlan(C_M), K_A_PIX).mode).toBe('scheduled')
    expect(quote(subscriptionPlan(K_M), K_A_PIX).reason).toBe('pix-target')
  })
})

describe('planTargetQuote: os cantos', () => {
  test('crédito zero (o período acaba hoje), assinatura cancelada: preço cheio na hora', () => {
    const canceled = subscriptionPlan(C_M, { renewing: false, nextChargeOn: null })
    expect(quote(canceled, K_M, 'yes', at('2026-10-03', '18:00'))).toMatchObject({
      mode: 'now',
      reason: 'upgrade',
      creditCents: 0,
      firstChargeCents: 9700,
      recurringFrom: '2026-11-03',
    })
  })

  test('renovando no dia do fim: renewal-close para hoje', () => {
    expect(quote(subscriptionPlan(C_M), K_M, 'yes', at('2026-10-03', '08:00'))).toMatchObject({
      mode: 'scheduled',
      reason: 'renewal-close',
      availableOn: '2026-10-03',
    })
    // Com 2 dias ainda dá para trocar na hora.
    expect(quote(subscriptionPlan(C_M), K_M, 'yes', at('2026-10-01')).mode).toBe('now')
  })

  test('valor pago com cupom: o crédito sai do valor pago', () => {
    const coupon = subscriptionPlan(C_M, {
      paidCycle: { paymentId: '40000000-0000-4000-8000-000000000002', amountCents: 5592 },
    })
    expect(quote(coupon, K_M, 'yes', at('2026-09-20'))).toMatchObject({
      mode: 'now',
      creditCents: 2424,
      firstChargeCents: 7276,
    })
  })

  test('o dia do fim que já passou (a carência) vira hoje', () => {
    const lapsed = subscriptionPlan(
      K_M,
      {
        renewing: false,
        nextChargeOn: null,
        paidPeriod: { startsAt: '2026-08-01T15:00:00.000Z', endsAt: '2026-09-01T15:00:00.000Z' },
      },
      '2026-09-01T15:00:00.000Z',
    )
    expect(quote(lapsed, C_M)).toMatchObject({ mode: 'scheduled', availableOn: '2026-09-03' })
  })

  test('o recomeço da cobrança segue o calendário do members (31/1 + 1 mês = 28/2)', () => {
    const january = subscriptionPlan(C_M, {
      paidPeriod: { startsAt: '2027-01-31T15:00:00.000Z', endsAt: '2027-02-28T15:00:00.000Z' },
    })
    expect(quote(january, K_M, 'yes', at('2027-01-31')).recurringFrom).toBe('2027-02-28')
  })

  test('a anual cancelada que a família quer pagar no Pix: no fim do período', () => {
    const canceledAnnual = subscriptionPlan(K_A, {
      renewing: false,
      nextChargeOn: null,
      paidPeriod: { startsAt: '2026-09-03T15:00:00.000Z', endsAt: '2027-09-03T15:00:00.000Z' },
    })
    expect(quote(canceledAnnual, K_A_PIX)).toMatchObject({
      mode: 'scheduled',
      reason: 'pix-target',
      availableOn: '2027-09-03',
    })
  })

  test('oferta fora do grupo não é alvo: recusa como desconhecido', () => {
    const extra: FamilyPlanOfferSummary = {
      ...K_M,
      id: PE_ID,
      slug: 'perfil-extra-mensal',
      productSku: 'perfil-extra',
      priceCents: 3990,
    }
    expect(quote({ state: 'none' }, extra)).toMatchObject({
      mode: 'not-allowed',
      reason: 'unknown',
    })
  })
})

// ── O estado da conta (seção 3.2) ───────────────────────────────────────────────────────────

describe('resolveFamilyPlanCurrent: o plano da família da conta agora', () => {
  const SUB_CODE = '30000000-0000-4000-8000-0000000000c1'
  const SUB_COMMUNITY = '30000000-0000-4000-8000-0000000000a1'
  const offerSkus = new Map<string, string | null>([
    [C_M.id, CODE_PLAN_PRODUCT_SKU],
    [C_6.id, CODE_PLAN_PRODUCT_SKU],
    [K_M.id, COMMUNITY_KIDS_PRODUCT_SKU],
    [K_A.id, COMMUNITY_KIDS_PRODUCT_SKU],
    [PE_ID, 'perfil-extra'],
    [COURSE_OFFER_ID, 'cade-todo-mundo'],
    [GONE_OFFER_ID, null],
  ])
  const offers = new Map([C_M, C_6, K_M, K_A].map((offer) => [offer.id, offer]))

  const item = (over: Partial<FamilyPlanAccessItem> = {}): FamilyPlanAccessItem => ({
    productId: '50000000-0000-4000-8000-000000000001',
    offerId: null,
    subscriptionId: null,
    expiresAt: '2026-10-06T15:00:00.000Z',
    grantedAt: '2026-09-03T15:00:00.000Z',
    kind: 'paid',
    accessType: 'all_kids_courses',
    ...over,
  })
  /** As matrículas do combo: a chave-mestra Kids e uma ferramenta, com a mesma assinatura. */
  const combo = (over: Partial<FamilyPlanAccessItem>): FamilyPlanAccessItem[] => [
    item(over),
    item({ productId: '50000000-0000-4000-8000-000000000002', accessType: 'tool', ...over }),
  ]
  const facts = (over: Partial<FamilyPlanSubscriptionFacts> = {}): FamilyPlanSubscriptionFacts => ({
    status: 'ACTIVE',
    cancelRequestedAt: null,
    amountCents: 6990,
    intervalMonths: 1,
    card: { brand: 'mastercard', last4: '4321' },
    paidPeriod: { startsAt: '2026-09-03T15:00:00.000Z', endsAt: '2026-10-03T15:00:00.000Z' },
    paidCycle: { paymentId: '40000000-0000-4000-8000-000000000001', amountCents: 6990 },
    nextExecution: '2026-10-03',
    pendingOperation: false,
    ...over,
  })
  const resolve = (
    items: FamilyPlanAccessItem[],
    subscriptions: [string, FamilyPlanSubscriptionFacts | null][] = [],
    over: { offerSkus?: ReadonlyMap<string, string | null> | null; now?: Date } = {},
  ): FamilyPlanCurrent =>
    resolveFamilyPlanCurrent({
      items,
      offerSkus: over.offerSkus === undefined ? offerSkus : over.offerSkus,
      offers,
      subscriptions: new Map(subscriptions),
      now: over.now ?? NOW,
    })

  test('sem matrícula que conte: nenhum plano (curso, perfil extra, oferta que o catálogo não tem)', () => {
    expect(resolve([])).toEqual({ state: 'none' })
    expect(
      resolve([
        item({ offerId: COURSE_OFFER_ID, accessType: 'course' }),
        item({ offerId: PE_ID, subscriptionId: '30000000-0000-4000-8000-0000000000e1' }),
        item({ offerId: GONE_OFFER_ID }),
        item({ accessType: 'course' }), // concedido à mão, mas não é a chave-mestra
      ]),
    ).toEqual({ state: 'none' })
  })

  test('presente não conta', () => {
    expect(resolve([item({ offerId: C_6.id, kind: 'gift' }), item({ kind: 'gift' })])).toEqual({
      state: 'none',
    })
  })

  test('a chave-mestra concedida à mão (sem oferta) é o plano manual', () => {
    expect(resolve([item({ kind: 'manual', expiresAt: null })])).toEqual({
      state: 'manual',
      sku: COMMUNITY_KIDS_PRODUCT_SKU,
    })
  })

  test('o plano PAGO vence o manual: a tela cuida do que a família paga', () => {
    const result = resolve(
      [
        item({ kind: 'manual', expiresAt: null }),
        ...combo({ offerId: C_M.id, subscriptionId: SUB_CODE }),
      ],
      [[SUB_CODE, facts()]],
    )
    expect(result).toMatchObject({ state: 'active', sku: CODE_PLAN_PRODUCT_SKU, offerId: C_M.id })
  })

  test('assinatura renovando: o fim do período pago, sem a carência', () => {
    const result = resolve(combo({ offerId: C_M.id, subscriptionId: SUB_CODE }), [
      [SUB_CODE, facts()],
    ])
    expect(result).toEqual({
      state: 'active',
      sku: CODE_PLAN_PRODUCT_SKU,
      offerId: C_M.id,
      offerSlug: C_M.slug,
      // A matrícula vale até 6/10 (3 dias de carência); o pago é até 3/10.
      paidUntil: '2026-10-03T15:00:00.000Z',
      billing: {
        kind: 'subscription',
        subscriptionId: SUB_CODE,
        renewing: true,
        amountCents: 6990,
        intervalMonths: 1,
        card: { brand: 'mastercard', last4: '4321' },
        paidPeriod: { startsAt: '2026-09-03T15:00:00.000Z', endsAt: '2026-10-03T15:00:00.000Z' },
        paidCycle: { paymentId: '40000000-0000-4000-8000-000000000001', amountCents: 6990 },
        nextChargeOn: '2026-10-03',
        overdue: false,
        busy: false,
      },
    })
  })

  test('assinatura cancelada e ainda valendo: não renova, sem próxima cobrança', () => {
    const result = resolve(combo({ offerId: C_M.id, subscriptionId: SUB_CODE }), [
      [SUB_CODE, facts({ status: 'CANCELED', nextExecution: null })],
    ])
    expect(result).toMatchObject({
      state: 'active',
      billing: { renewing: false, nextChargeOn: null, busy: false, overdue: false },
    })
  })

  test('a assinatura RENOVANDO vence o plano que termina mais tarde', () => {
    const result = resolve(
      [
        ...combo({ offerId: C_6.id, expiresAt: '2027-03-03T15:00:00.000Z' }),
        ...combo({ offerId: K_M.id, subscriptionId: SUB_COMMUNITY }),
      ],
      [[SUB_COMMUNITY, facts({ amountCents: 9700 })]],
    )
    expect(result).toMatchObject({ state: 'active', offerId: K_M.id, billing: { renewing: true } })
  })

  test('sem assinatura renovando, vence o que termina mais tarde', () => {
    const result = resolve(
      [
        ...combo({ offerId: C_M.id, subscriptionId: SUB_CODE }),
        ...combo({ offerId: C_6.id, expiresAt: '2027-03-03T15:00:00.000Z' }),
      ],
      [[SUB_CODE, facts({ status: 'CANCELED' })]],
    )
    expect(result).toMatchObject({
      state: 'active',
      offerId: C_6.id,
      paidUntil: '2027-03-03T15:00:00.000Z',
      billing: { kind: 'one-time' },
    })
  })

  test('duas assinaturas renovando (a troca na hora antes de cancelar a antiga): a que vai mais longe', () => {
    const result = resolve(
      [
        ...combo({ offerId: C_M.id, subscriptionId: SUB_CODE }),
        ...combo({ offerId: K_M.id, subscriptionId: SUB_COMMUNITY }),
      ],
      [
        [SUB_CODE, facts()],
        [
          SUB_COMMUNITY,
          facts({
            amountCents: 9700,
            paidPeriod: {
              startsAt: '2026-09-03T18:00:00.000Z',
              endsAt: '2026-10-03T18:00:00.000Z',
            },
          }),
        ],
      ],
    )
    expect(result).toMatchObject({ offerId: K_M.id })
  })

  test('os 6 meses renovados antes: o maior fim e a compra mais recente', () => {
    const result = resolve([
      ...combo({ offerId: C_6.id, expiresAt: '2027-03-03T15:00:00.000Z' }),
      ...combo({
        offerId: C_6.id,
        expiresAt: '2027-09-03T15:00:00.000Z',
        grantedAt: '2027-02-10T15:00:00.000Z',
      }),
    ])
    expect(result).toEqual({
      state: 'active',
      sku: CODE_PLAN_PRODUCT_SKU,
      offerId: C_6.id,
      offerSlug: C_6.slug,
      paidUntil: '2027-09-03T15:00:00.000Z',
      billing: { kind: 'one-time', purchasedAt: '2027-02-10T15:00:00.000Z' },
    })
  })

  test('a anual da Comunidade paga no Pix é avulsa (sem assinatura)', () => {
    expect(
      resolve(combo({ offerId: K_A.id, expiresAt: '2027-09-03T15:00:00.000Z' })),
    ).toMatchObject({
      state: 'active',
      sku: COMMUNITY_KIDS_PRODUCT_SKU,
      billing: { kind: 'one-time' },
    })
  })

  test('overdue: ACTIVE com o período pago terminado num dia anterior ao de hoje', () => {
    const lastMonth = {
      paidPeriod: { startsAt: '2026-08-01T15:00:00.000Z', endsAt: '2026-09-01T15:00:00.000Z' },
    }
    expect(
      resolve(combo({ offerId: C_M.id, subscriptionId: SUB_CODE }), [[SUB_CODE, facts(lastMonth)]]),
    ).toMatchObject({ billing: { overdue: true, renewing: true } })
    // No próprio dia da renovação a cobrança ainda pode estar a caminho.
    expect(
      resolve(combo({ offerId: C_M.id, subscriptionId: SUB_CODE }), [[SUB_CODE, facts()]], {
        now: at('2026-10-03', '20:00'),
      }),
    ).toMatchObject({ billing: { overdue: false } })
    // Cancelada no fim do período não é cobrança em aberto.
    expect(
      resolve(combo({ offerId: C_M.id, subscriptionId: SUB_CODE }), [
        [SUB_CODE, facts({ ...lastMonth, status: 'CANCELED' })],
      ]),
    ).toMatchObject({ billing: { overdue: false } })
  })

  test('busy: operação pendente, cancelamento sem confirmar e assinatura PENDING', () => {
    const busyWith = (over: Partial<FamilyPlanSubscriptionFacts>) =>
      resolve(combo({ offerId: C_M.id, subscriptionId: SUB_CODE }), [[SUB_CODE, facts(over)]])
    expect(busyWith({ pendingOperation: true })).toMatchObject({
      billing: { busy: true, renewing: true },
    })
    expect(busyWith({ cancelRequestedAt: '2026-09-02T15:00:00.000Z' })).toMatchObject({
      billing: { busy: true, renewing: false, nextChargeOn: null },
    })
    expect(busyWith({ status: 'PENDING' })).toMatchObject({
      billing: { busy: true, renewing: false },
    })
    // Cancelamento já confirmado não é busy.
    expect(
      busyWith({ status: 'CANCELED', cancelRequestedAt: '2026-09-02T15:00:00.000Z' }),
    ).toMatchObject({ billing: { busy: false } })
  })

  test('sem o período pago: a validade da matrícula, e a troca na hora recusada', () => {
    const current = resolve(combo({ offerId: C_M.id, subscriptionId: SUB_CODE }), [
      [SUB_CODE, facts({ paidPeriod: null, paidCycle: null })],
    ])
    expect(current).toMatchObject({
      state: 'active',
      paidUntil: '2026-10-06T15:00:00.000Z',
      billing: { paidPeriod: null, paidCycle: null, overdue: false },
    })
    expect(quote(current, K_M)).toMatchObject({ mode: 'not-allowed', reason: 'period-unknown' })
  })

  test('leitura incompleta é unknown: quem decide nunca libera no escuro', () => {
    const plan = combo({ offerId: C_M.id, subscriptionId: SUB_CODE })
    // O members ou o catálogo sem resposta.
    expect(resolve(plan, [[SUB_CODE, facts()]], { offerSkus: null })).toEqual({ state: 'unknown' })
    // A oferta de uma matrícula que conta sem SKU lido (mesmo um curso).
    expect(
      resolve(
        [...plan, item({ offerId: '20000000-0000-4000-8000-0000000000ff' })],
        [[SUB_CODE, facts()]],
      ),
    ).toEqual({ state: 'unknown' })
    // O payments sem resposta, ou a assinatura que não foi lida.
    expect(resolve(plan, [[SUB_CODE, null]])).toEqual({ state: 'unknown' })
    expect(resolve(plan)).toEqual({ state: 'unknown' })
    // Oferta do grupo sem o resumo do catálogo.
    expect(
      resolveFamilyPlanCurrent({
        items: plan,
        offerSkus,
        offers: new Map(),
        subscriptions: new Map([[SUB_CODE, facts()]]),
        now: NOW,
      }),
    ).toEqual({ state: 'unknown' })
    // Plano avulso sem validade (o catálogo não vende): não dá para dizer até quando vale.
    expect(resolve([item({ offerId: C_6.id, expiresAt: null })])).toEqual({ state: 'unknown' })
  })

  test('o presente com oferta não lida não deixa a leitura incompleta', () => {
    expect(
      resolve([item({ offerId: '20000000-0000-4000-8000-0000000000ff', kind: 'gift' })]),
    ).toEqual({ state: 'none' })
  })

  test('do estado à cotação: C-M renovando em 3/9 cota a Comunidade mensal por R$ 27,10', () => {
    const current = resolve(combo({ offerId: C_M.id, subscriptionId: SUB_CODE }), [
      [SUB_CODE, facts()],
    ])
    expect(quote(current, K_M)).toMatchObject({
      mode: 'now',
      reason: 'upgrade',
      creditCents: 6990,
      firstChargeCents: 2710,
      recurringFrom: '2026-10-03',
    })
    expect(quote(current, C_M).reason).toBe('same-plan')
    expect(quote(current, C_6).reason).toBe('pix-target')
  })
})

// ── A cortesia da instituição no estado do plano (lote 16, seção 3.9) ───────────────────────

describe('lote 16: a cortesia no estado do plano', () => {
  const SUB_CODE = '30000000-0000-4000-8000-0000000000c1'
  const offerSkus = new Map<string, string | null>([
    [C_M.id, CODE_PLAN_PRODUCT_SKU],
    [C_6.id, CODE_PLAN_PRODUCT_SKU],
    [K_M.id, COMMUNITY_KIDS_PRODUCT_SKU],
    [K_A.id, COMMUNITY_KIDS_PRODUCT_SKU],
  ])
  const offers = new Map([C_M, C_6, K_M, K_A].map((offer) => [offer.id, offer]))
  /** O mês de dezembro da cortesia vale até 00:00 de 3/1 (o fim do mês e a folga). */
  const DECEMBER_UNTIL = '2027-01-03T03:00:00.000Z'
  const NOVEMBER_UNTIL = '2026-12-03T03:00:00.000Z'

  const item = (over: Partial<FamilyPlanAccessItem> = {}): FamilyPlanAccessItem => ({
    productId: '50000000-0000-4000-8000-000000000001',
    offerId: null,
    subscriptionId: null,
    expiresAt: '2026-10-06T15:00:00.000Z',
    grantedAt: '2026-09-03T15:00:00.000Z',
    kind: 'paid',
    accessType: 'all_kids_courses',
    ...over,
  })
  /** As matrículas da cortesia: o combo do plano pelo código mensal, `manual`, pela instituição. */
  const courtesy = (expiresAt: string | null = DECEMBER_UNTIL): FamilyPlanAccessItem[] => [
    item({ offerId: C_M.id, kind: 'manual', origin: 'institution-courtesy', expiresAt }),
    item({
      productId: '50000000-0000-4000-8000-000000000002',
      offerId: C_M.id,
      kind: 'manual',
      origin: 'institution-courtesy',
      accessType: 'tool',
      expiresAt,
    }),
  ]
  const facts = (over: Partial<FamilyPlanSubscriptionFacts> = {}): FamilyPlanSubscriptionFacts => ({
    status: 'ACTIVE',
    cancelRequestedAt: null,
    amountCents: 6990,
    intervalMonths: 1,
    card: { brand: 'mastercard', last4: '4321' },
    paidPeriod: { startsAt: '2026-12-03T15:00:00.000Z', endsAt: '2027-01-03T15:00:00.000Z' },
    paidCycle: { paymentId: '40000000-0000-4000-8000-000000000001', amountCents: 6990 },
    nextExecution: '2027-01-03',
    pendingOperation: false,
    ...over,
  })
  const DEC = at('2026-12-10')
  const resolve = (
    items: FamilyPlanAccessItem[],
    subscriptions: [string, FamilyPlanSubscriptionFacts | null][] = [],
    over: { offerSkus?: ReadonlyMap<string, string | null> | null } = {},
  ): FamilyPlanCurrent =>
    resolveFamilyPlanCurrent({
      items,
      offerSkus: over.offerSkus === undefined ? offerSkus : over.offerSkus,
      offers,
      subscriptions: new Map(subscriptions),
      now: DEC,
    })
  const COURTESY_CURRENT: FamilyPlanCurrent = {
    state: 'manual',
    sku: CODE_PLAN_PRODUCT_SKU,
    courtesy: { accessUntil: DECEMBER_UNTIL },
  }

  test('a cortesia sozinha é o plano pelo código liberado, com a validade', () => {
    expect(resolve(courtesy())).toEqual(COURTESY_CURRENT)
  })

  test('dois meses (a folga) ou duas instituições: vale a maior validade', () => {
    expect(resolve([...courtesy(NOVEMBER_UNTIL), ...courtesy(DECEMBER_UNTIL)])).toEqual(
      COURTESY_CURRENT,
    )
  })

  test('não precisa da leitura da oferta (o SKU vem do contrato); sem o members, unknown', () => {
    expect(resolve(courtesy(), [], { offerSkus: new Map() })).toEqual(COURTESY_CURRENT)
    expect(resolve(courtesy(), [], { offerSkus: null })).toEqual({ state: 'unknown' })
  })

  test('o plano pago vence: a assinatura renovando e os 6 meses', () => {
    expect(
      resolve(
        [...courtesy(), item({ offerId: C_M.id, subscriptionId: SUB_CODE })],
        [[SUB_CODE, facts()]],
      ),
    ).toMatchObject({
      state: 'active',
      sku: CODE_PLAN_PRODUCT_SKU,
      offerId: C_M.id,
      billing: { kind: 'subscription', renewing: true },
    })
    expect(
      resolve([...courtesy(), item({ offerId: C_6.id, expiresAt: '2027-05-10T15:00:00.000Z' })]),
    ).toMatchObject({ state: 'active', offerId: C_6.id, billing: { kind: 'one-time' } })
  })

  test('a Comunidade concedida à mão vence a cortesia', () => {
    expect(resolve([...courtesy(), item({ kind: 'manual', expiresAt: null })])).toEqual({
      state: 'manual',
      sku: COMMUNITY_KIDS_PRODUCT_SKU,
    })
  })

  test("o item 'institution' (a vaga da escola do lote 29) é ignorado", () => {
    const schoolSeat = item({ kind: 'manual', origin: 'institution', expiresAt: null })
    expect(resolve([schoolSeat])).toEqual({ state: 'none' })
    expect(resolve([schoolSeat, item({ ...schoolSeat, offerId: C_6.id })])).toEqual({
      state: 'none',
    })
    expect(resolve([schoolSeat, ...courtesy()])).toEqual(COURTESY_CURRENT)
  })

  test('cortesia sem validade: unknown quando é ela que decide', () => {
    expect(resolve(courtesy(null))).toEqual({ state: 'unknown' })
    expect(resolve([...courtesy(DECEMBER_UNTIL), ...courtesy(null)])).toEqual({ state: 'unknown' })
    // Com o plano pago, a cortesia não decide.
    expect(
      resolve(
        [...courtesy(null), item({ offerId: C_M.id, subscriptionId: SUB_CODE })],
        [[SUB_CODE, facts()]],
      ),
    ).toMatchObject({ state: 'active', offerId: C_M.id })
  })

  test('sem origem (o members antigo ou uma compra), tudo como antes', () => {
    const paid = item({ offerId: C_M.id, subscriptionId: SUB_CODE })
    const before = resolve([paid], [[SUB_CODE, facts()]])
    expect(resolve([{ ...paid, origin: null }], [[SUB_CODE, facts()]])).toEqual(before)
    expect(before).toMatchObject({ state: 'active', offerId: C_M.id })
  })

  test('na tela Planos, todo alvo é not-allowed/manual-plan (a troca é pelo Atendimento)', () => {
    const current = resolve(courtesy())
    for (const target of [C_M, C_6, K_M, K_A, K_A_PIX])
      expect(quote(current, target, 'yes', DEC)).toMatchObject({
        mode: 'not-allowed',
        reason: 'manual-plan',
      })
  })
})

describe('lote 16 (revisão): a cortesia que não renovou deixa comprar antes de vencer', () => {
  const ALL = [C_M, C_6, K_M, K_A, K_A_PIX]
  /** A cortesia de dezembro, sem renovar: vale até 00:00 de 3/1 (o fim do mês e a folga). */
  const december: FamilyPlanCurrent = {
    state: 'manual',
    sku: CODE_PLAN_PRODUCT_SKU,
    courtesy: { accessUntil: '2027-01-03T03:00:00.000Z' },
  }
  /** A mesma cortesia renovada na janela: a validade passou para o mês seguinte. */
  const renewed: FamilyPlanCurrent = {
    state: 'manual',
    sku: CODE_PLAN_PRODUCT_SKU,
    courtesy: { accessUntil: '2027-02-03T03:00:00.000Z' },
  }
  const modes = (
    current: FamilyPlanCurrent,
    now: Date,
    codeEligibility: 'yes' | 'no' | 'unknown' = 'yes',
  ) =>
    ALL.map((target) => {
      const result = quote(current, target, codeEligibility, now)
      return `${target.slug}:${result.mode}:${result.reason ?? ''}`
    })
  const purchaseAll = ALL.map((target) => `${target.slug}:purchase:`)
  const manualAll = ALL.map((target) => `${target.slug}:not-allowed:manual-plan`)

  test('no meio do mês e na véspera do último dia: manual-plan', () => {
    expect(modes(december, at('2026-12-10'))).toEqual(manualAll)
    expect(modes(december, at('2026-12-30', '23:59'))).toEqual(manualAll)
    // 02:30 UTC de 31/12 ainda é 30/12 em São Paulo.
    expect(modes(december, new Date('2026-12-31T02:30:00.000Z'))).toEqual(manualAll)
    expect(courtesyPlanEnding(december, at('2026-12-30', '23:59'))).toBe(false)
  })

  test('do último dia sem renovar até vencer: a resposta de quem não tem plano', () => {
    for (const now of [
      at('2026-12-31', '00:00'),
      at('2026-12-31', '23:59'),
      at('2027-01-02', '23:59'),
    ]) {
      expect(courtesyPlanEnding(december, now)).toBe(true)
      expect(modes(december, now)).toEqual(purchaseAll)
      // Igual à linha "sem plano", campo a campo.
      for (const target of ALL)
        expect(quote(december, target, 'yes', now)).toEqual(
          quote({ state: 'none' }, target, 'yes', now),
        )
    }
  })

  test('sem a elegibilidade, o código tem a recusa de sempre; a Comunidade segue comprável', () => {
    const now = at('2026-12-31')
    expect(quote(december, C_M, 'no', now)).toMatchObject({
      mode: 'not-allowed',
      reason: 'not-eligible',
    })
    expect(quote(december, C_6, 'unknown', now)).toMatchObject({
      mode: 'not-allowed',
      reason: 'eligibility-unknown',
    })
    expect(quote(december, K_M, 'no', now)).toMatchObject({ mode: 'purchase', reason: null })
  })

  test('renovada (validade no mês seguinte): manual-plan no último dia e no mês novo', () => {
    expect(modes(renewed, at('2026-12-31'))).toEqual(manualAll)
    expect(modes(renewed, at('2027-01-15'))).toEqual(manualAll)
    expect(courtesyPlanEnding(renewed, at('2026-12-31'))).toBe(false)
    // No último dia do mês novo, sem renovar de novo, abre a compra.
    expect(modes(renewed, at('2027-01-31'))).toEqual(purchaseAll)
  })

  test('o mês sai da validade mesmo com um desvio pequeno; fevereiro tem 28 dias', () => {
    for (const accessUntil of [
      '2027-01-03T03:00:00.001Z', // um instante depois
      '2027-01-03T02:59:59.999Z', // um instante antes
      '2027-01-02T03:00:00.000Z', // um dia de folga a menos
      '2027-01-04T03:00:00.000Z', // um dia a mais
    ]) {
      const current: FamilyPlanCurrent = { ...december, courtesy: { accessUntil } }
      expect(courtesyPlanEnding(current, at('2026-12-30', '23:59'))).toBe(false)
      expect(courtesyPlanEnding(current, at('2026-12-31', '00:00'))).toBe(true)
    }
    const february: FamilyPlanCurrent = {
      ...december,
      courtesy: { accessUntil: '2027-03-03T03:00:00.000Z' },
    }
    expect(courtesyPlanEnding(february, at('2027-02-27', '23:59'))).toBe(false)
    expect(courtesyPlanEnding(february, at('2027-02-28', '00:00'))).toBe(true)
  })

  test('a Comunidade manual e a validade ilegível ficam no manual-plan (lado seguro)', () => {
    const community: FamilyPlanCurrent = { state: 'manual', sku: COMMUNITY_KIDS_PRODUCT_SKU }
    expect(modes(community, at('2026-12-31'))).toEqual(manualAll)
    const unreadable: FamilyPlanCurrent = { ...december, courtesy: { accessUntil: 'ontem' } }
    expect(modes(unreadable, at('2027-01-02'))).toEqual(manualAll)
    expect(courtesyPlanEnding({ state: 'none' }, at('2026-12-31'))).toBe(false)
    expect(courtesyPlanEnding(community, at('2026-12-31'))).toBe(false)
  })
})
