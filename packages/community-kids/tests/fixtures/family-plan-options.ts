import type {
  FamilyPlanCurrent,
  FamilyPlanOfferSummary,
  FamilyPlanOptionsView,
  PlanChangeView,
  PlanTargetQuote,
} from '@sistemazero/core/family-plan'
import type { InstitutionEnrollmentView } from '@sistemazero/core/institutions'

/**
 * As leituras de mentira da Conta e da tela Planos (lote 15): a forma do `plan-options` do funil
 * (`FamilyPlanOptionsView` do core), com os preços do seed do catálogo do lote 13. Cada teste parte
 * de `options()` e troca só o que importa.
 */

export const SUB_PLAN = '90000000-0000-4000-8000-000000000001'
export const SUB_EXTRA_1 = '90000000-0000-4000-8000-000000000002'
export const SUB_EXTRA_2 = '90000000-0000-4000-8000-000000000003'
export const CHANGE_ID = 'a0000000-0000-4000-8000-000000000015'

function offer(
  slug: string,
  sku: string,
  priceCents: number,
  interval: number | null,
  paymentMethods: ('pix' | 'card')[],
): FamilyPlanOfferSummary {
  return {
    id: `${slug}-id`,
    slug,
    name: slug,
    productSku: sku,
    priceCents,
    pricingMode: interval === null ? 'one_time' : 'subscription',
    billingIntervalMonths: interval,
    accessDurationValue: interval === null ? 6 : null,
    accessDurationUnit: interval === null ? 'months' : null,
    paymentMethods,
    guaranteeDays: 7,
  }
}

export const OFFERS = {
  codeMonthly: offer('plano-familia-codigo-mensal', 'plano-familia-codigo', 6990, 1, ['card']),
  codeSixMonths: offer('plano-familia-codigo-6-meses', 'plano-familia-codigo', 39900, null, [
    'pix',
  ]),
  communityMonthly: offer('comunidade-dos-criadores-mensal', 'comunidade-dos-criadores', 9700, 1, [
    'card',
  ]),
  communityAnnual: offer('comunidade-dos-criadores-anual', 'comunidade-dos-criadores', 97000, 12, [
    'card',
    'pix',
  ]),
  extraProfile: offer('perfil-extra-mensal', 'perfil-extra', 3990, 1, ['card']),
} satisfies FamilyPlanOptionsView['offers']

export type ActivePlan = Extract<FamilyPlanCurrent, { state: 'active' }>
export type SubscriptionBilling = Extract<ActivePlan['billing'], { kind: 'subscription' }>

/**
 * Um plano por assinatura: a mensal pelo código (`code`) ou a da Comunidade (`community`), paga de
 * 3/9 a 3/10 (o exemplo da B9). `over` troca campos da cobrança (`renewing: false` = cancelada e
 * ainda valendo).
 */
export function subscriptionPlan(
  plan: 'code' | 'community',
  over: Partial<SubscriptionBilling> = {},
): ActivePlan {
  const offer = plan === 'code' ? OFFERS.codeMonthly : OFFERS.communityMonthly
  return {
    state: 'active',
    sku: plan === 'code' ? 'plano-familia-codigo' : 'comunidade-dos-criadores',
    offerId: offer.id,
    offerSlug: offer.slug,
    paidUntil: '2026-10-03T15:00:00.000Z',
    billing: {
      kind: 'subscription',
      subscriptionId: SUB_PLAN,
      renewing: true,
      amountCents: offer.priceCents,
      intervalMonths: 1,
      card: { brand: 'visa', last4: '4321' },
      paidPeriod: { startsAt: '2026-09-03T15:00:00.000Z', endsAt: '2026-10-03T15:00:00.000Z' },
      paidCycle: { paymentId: 'pagamento-1', amountCents: offer.priceCents },
      nextChargeOn: '2026-10-03',
      overdue: false,
      busy: false,
      ...over,
    },
  }
}

/** A mensal pelo código renovando. */
export const CODE_MONTHLY_RENEWING: ActivePlan = subscriptionPlan('code')

/** A mensal da Comunidade renovando. */
export const COMMUNITY_MONTHLY_RENEWING: ActivePlan = subscriptionPlan('community')

/** Os 6 meses pelo código, pagos no Pix, valendo até 3/3/2027. */
export const CODE_SIX_MONTHS: ActivePlan = {
  state: 'active',
  sku: 'plano-familia-codigo',
  offerId: OFFERS.codeSixMonths.id,
  offerSlug: OFFERS.codeSixMonths.slug,
  paidUntil: '2027-03-03T15:00:00.000Z',
  billing: { kind: 'one-time', purchasedAt: '2026-09-03T15:00:00.000Z' },
}

export function quote(over: Partial<PlanTargetQuote> & { offerSlug: string }): PlanTargetQuote {
  return {
    mode: 'not-allowed',
    reason: 'same-plan',
    priceCents: 0,
    creditCents: 0,
    firstChargeCents: null,
    recurringFrom: null,
    availableOn: null,
    startsOn: null,
    ...over,
  }
}

export const SCHEDULED_CHANGE: PlanChangeView = {
  id: CHANGE_ID,
  status: 'scheduled',
  mode: 'scheduled',
  reason: 'downgrade',
  fromSku: 'comunidade-dos-criadores',
  fromOfferSlug: OFFERS.communityMonthly.slug,
  toSku: 'plano-familia-codigo',
  toOfferSlug: OFFERS.codeMonthly.slug,
  creditCents: 0,
  firstChargeCents: null,
  availableOn: '2099-10-03',
  oldCancel: 'confirmed',
  createdAt: '2026-09-10T12:00:00.000Z',
}

export function options(over: Partial<FamilyPlanOptionsView> = {}): FamilyPlanOptionsView {
  return {
    current: CODE_MONTHLY_RENEWING,
    eligibility: {
      codePlan: 'yes',
      institutions: [{ id: 'inst-1', name: 'Clínica Girassol', kind: 'clinica' }],
    },
    offers: OFFERS,
    targets: [],
    openChange: null,
    extraProfiles: {
      active: 0,
      max: 3,
      nextSlot: 1,
      canBuy: true,
      reason: null,
      subscriptions: [],
    },
    checkedAt: '2026-09-03T12:00:00.000Z',
    ...over,
  }
}

export function enrollment(
  over: Partial<InstitutionEnrollmentView> = {},
): InstitutionEnrollmentView {
  return {
    id: '70000000-0000-4000-8000-000000000015',
    code: 'GIRASSOL-CRIAR',
    institutionName: 'Clínica Girassol',
    institutionKind: 'clinica',
    status: 'confirmada',
    payable: false,
    institutionSellsCodePlan: true,
    child: { profileId: '80000000-0000-4000-8000-000000000001', name: 'Theo' },
    grade: null,
    professionalName: 'Camila L.',
    authorization: {
      version: 'inscricao-2026-12-v1',
      text: 'Autorizo Camila L., da Clínica Girassol, a ver o posto de Theo.',
      at: '2026-09-01T12:00:00.000Z',
    },
    confirmedAt: '2026-09-01T12:05:00.000Z',
    endedAt: null,
    createdAt: '2026-09-01T12:00:00.000Z',
    ...over,
  }
}
