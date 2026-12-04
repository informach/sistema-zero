import {
  type CourseCreditSourceFact,
  type FamilyCourseCreditRefusal,
  type FamilyPricingQuote,
  type FamilyQuoteCoverage,
  familyCourseCredit,
  familyCourseCreditCeilingCents,
} from '@sistemazero/core/family-commerce'
import {
  type CourseCreditFacts,
  type CourseCreditPurchase,
  type FamilyAuthority,
  FamilyOrderValidationError,
  OrderDependencyUnavailableError,
} from './ports'

/** Frases para a família, uma por recusa da regra do Core. */
export const COURSE_CREDIT_REFUSALS: Readonly<Record<FamilyCourseCreditRefusal, string>> = {
  not_eligible: 'Este curso não gera crédito na assinatura.',
  coupon_not_stackable: 'Este cupom não se soma ao crédito do curso.',
  not_first_subscription: 'O crédito do curso vale só na primeira assinatura da família.',
  not_settled: 'O pagamento do curso ainda não foi confirmado.',
  refunded: 'O curso foi estornado e não gera crédito.',
  already_used: 'O crédito deste curso já foi usado.',
  expired: 'O prazo do curso terminou, e o crédito não vale mais.',
  not_family_adult: 'O curso precisa ser de um dos adultos da família.',
  owner_authorization_required:
    'O curso é do outro adulto da família, e ele precisa autorizar o uso do crédito.',
  nothing_to_credit: 'Não há valor de crédito a usar nesta compra.',
}

export type CourseCreditFactsDeps = Readonly<{
  family: Pick<FamilyAuthority, 'courseCreditAdults'>
  courseCredits: CourseCreditFacts
  /** A família já teve uma base financiada em outro pedido. */
  familyHadBase(familyId: string, exceptOrderId: string | null): Promise<boolean>
  clock: () => Date
}>

type Evaluated = Readonly<{
  purchase: CourseCreditPurchase
  source: CourseCreditSourceFact | null
  result: ReturnType<typeof familyCourseCredit>
}>

/**
 * Lê os fatos de cada dono (Auth: adultos; Members: curso e prazo; Payments: dinheiro e reserva) e
 * aplica a regra do Core. `orderId` é o pedido em curso: a reserva dele mesmo não conta como uso.
 */
async function evaluate(
  deps: CourseCreditFactsDeps,
  input: Readonly<{
    accountId: string
    familyId: string
    orderId: string | null
    coverage: FamilyQuoteCoverage
    /** O teto da regra: a base cotada, no mensal menos o mínimo da primeira cobrança no cartão. */
    baseNetCents: number
    paymentId?: string
  }>,
): Promise<readonly Evaluated[]> {
  const adults = await deps.family.courseCreditAdults(input.accountId, input.familyId)
  if (!adults?.includes(input.accountId))
    throw new FamilyOrderValidationError(COURSE_CREDIT_REFUSALS.not_family_adult)
  const purchases = (await deps.courseCredits.purchases(adults)).filter(
    (item) => input.paymentId === undefined || item.paymentId === input.paymentId,
  )
  if (!purchases.length) return []
  const paymentIds = [...new Set(purchases.map((item) => item.paymentId))].slice(0, 50)
  const sources = new Map(
    (await deps.courseCredits.sources(adults, paymentIds)).map((item) => [item.paymentId, item]),
  )
  const firstSubscription =
    input.coverage.activeFamilyPlan === null &&
    !(await deps.familyHadBase(input.familyId, input.orderId))
  const now = deps.clock()
  return purchases
    .filter((purchase) => paymentIds.includes(purchase.paymentId))
    .map((purchase) => {
      const source = sources.get(purchase.paymentId) ?? null
      if (source && source.ownerAccountId !== purchase.accountId)
        throw new OrderDependencyUnavailableError(
          'payments',
          'Titular do curso divergente entre Members e Payments.',
        )
      const result = source
        ? familyCourseCredit({
            source: {
              paymentId: purchase.paymentId,
              standaloneCourse: true,
              ownerAccountId: purchase.accountId,
              paidCents: source.paidCents,
              settled: source.settled,
              refunded: source.refunded,
              accessEndsAt: purchase.accessEndsAt,
              alreadyUsed: source.claim !== null && source.claim.orderId !== input.orderId,
            },
            confirmedAdultIds: adults,
            buyerAccountId: input.accountId,
            // A autorização do titular para o outro adulto é o passo seguinte (ainda não existe).
            ownerAuthorized: false,
            firstSubscription,
            baseNetCents: input.baseNetCents,
            // A cotação familiar ainda não tem cupom: o desconto da linha é preço, não cupom.
            couponCents: 0,
            couponStackingAllowed: false,
            now,
          })
        : ({ ok: false, reason: 'not_eligible' } as const)
      return { purchase, source, result }
    })
}

/**
 * A base da cotação que recebe o crédito, ou a frase que diz por que não há. No mensal o crédito
 * reduz só a primeira cobrança da base; nos 12 meses, a base paga de uma vez. Bibliotecas e extras
 * ficam fora nos dois casos.
 */
function creditableBase(quote: FamilyPricingQuote) {
  const base = quote.components.find(
    (item) => item.benefits.familyProfileCapacity > 0 && !item.coTerm,
  )
  if (!base) throw new FamilyOrderValidationError('O crédito do curso vale na assinatura familiar.')
  if (base.renewsLicense)
    throw new FamilyOrderValidationError(COURSE_CREDIT_REFUSALS.not_first_subscription)
  const line = quote.snapshot.lines.find((item) => item.componentId === base.componentId)
  if (!line) throw new FamilyOrderValidationError('A base da assinatura não está na cotação.')
  return {
    componentId: base.componentId,
    ceilingCents: familyCourseCreditCeilingCents({
      netCents: line.netCents,
      recurring: base.pricingMode === 'subscription',
    }),
  }
}

/**
 * Crédito que o servidor confere para o pedido. O valor esperado pela tela tem de ser o mesmo que a
 * regra dá agora: é o aceite explícito do valor; divergência pede para conferir de novo.
 */
export async function resolveOrderCourseCredit(
  deps: CourseCreditFactsDeps,
  input: Readonly<{
    accountId: string
    familyId: string
    orderId: string
    quote: FamilyPricingQuote
    coverage: FamilyQuoteCoverage
    sourcePaymentId: string
    expectedCreditCents: number
  }>,
): Promise<Readonly<{ sourcePaymentId: string; baseComponentId: string; creditCents: number }>> {
  const base = creditableBase(input.quote)
  const [found] = await evaluate(deps, {
    accountId: input.accountId,
    familyId: input.familyId,
    orderId: input.orderId,
    coverage: input.coverage,
    baseNetCents: base.ceilingCents,
    paymentId: input.sourcePaymentId,
  })
  if (!found) throw new FamilyOrderValidationError(COURSE_CREDIT_REFUSALS.not_eligible)
  if (!found.result.ok)
    throw new FamilyOrderValidationError(COURSE_CREDIT_REFUSALS[found.result.reason])
  if (found.result.creditCents !== input.expectedCreditCents)
    throw new FamilyOrderValidationError(
      'O valor do crédito do curso mudou. Confira o novo valor antes de continuar.',
    )
  return {
    sourcePaymentId: input.sourcePaymentId,
    baseComponentId: base.componentId,
    creditCents: found.result.creditCents,
  }
}

export type CourseCreditOption = Readonly<{
  paymentId: string
  ownerAccountId: string
  name: string
  accessEndsAt: string | null
  paidCents: number | null
  /** Quanto abate da base informada; `null` quando o curso não gera crédito. */
  creditCents: number | null
  /** O que sobra do valor pago e não vira saldo (`null` sem crédito). */
  unusedCents: number | null
  refusal: Readonly<{ reason: FamilyCourseCreditRefusal; message: string }> | null
}>

/**
 * Cursos dos adultos da família e quanto cada um abateria da base mostrada na tela (mensal ou de
 * 12 meses), com o mesmo teto que o pedido confere.
 */
export async function courseCreditOptions(
  deps: CourseCreditFactsDeps,
  input: Readonly<{
    accountId: string
    familyId: string
    coverage: FamilyQuoteCoverage
    base: Readonly<{ netCents: number; recurring: boolean }>
  }>,
): Promise<readonly CourseCreditOption[]> {
  const evaluated = await evaluate(deps, {
    accountId: input.accountId,
    familyId: input.familyId,
    coverage: input.coverage,
    orderId: null,
    baseNetCents: familyCourseCreditCeilingCents(input.base),
  })
  return evaluated.map(({ purchase, source, result }) => ({
    paymentId: purchase.paymentId,
    ownerAccountId: purchase.accountId,
    name: purchase.name,
    accessEndsAt: purchase.accessEndsAt,
    paidCents: source?.paidCents ?? null,
    creditCents: result.ok ? result.creditCents : null,
    unusedCents: result.ok && source ? source.paidCents - result.creditCents : null,
    refusal: result.ok
      ? null
      : { reason: result.reason, message: COURSE_CREDIT_REFUSALS[result.reason] },
  }))
}
