import {
  type CourseCreditSourceFact,
  courseCreditOwnerAuthorized,
  type FamilyCourseCreditBase,
  type FamilyCourseCreditRefusal,
  type FamilyPricingQuote,
  type FamilyQuoteCoverage,
  familyCourseCredit,
  familyCourseCreditCoversFirstMonth,
} from '@sistemazero/core/family-commerce'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import {
  type CourseCreditAuthorization,
  type CourseCreditAuthorizations,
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
  /** Autorizações vivas do titular para o outro adulto. */
  authorizations: Pick<CourseCreditAuthorizations, 'live'>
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
    /** A base cotada que recebe o crédito (a régua do mensal é outra). */
    base: FamilyCourseCreditBase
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
  // Só os cursos do outro adulto pedem a autorização do titular.
  const others = purchases
    .filter((item) => item.accountId !== input.accountId && paymentIds.includes(item.paymentId))
    .map((item) => item.paymentId)
  const authorizations = others.length
    ? await deps.authorizations.live(input.familyId, [...new Set(others)])
    : []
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
            ownerAuthorized: courseCreditOwnerAuthorized({
              familyId: input.familyId,
              sourcePaymentId: purchase.paymentId,
              ownerAccountId: purchase.accountId,
              buyerAccountId: input.accountId,
              authorizations,
            }),
            firstSubscription,
            base: input.base,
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
 * zera o primeiro mês ou reduz só a primeira cobrança da base; nos 12 meses, abate a base paga de
 * uma vez. Bibliotecas e extras ficam fora nos dois casos.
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
    base: { netCents: line.netCents, recurring: base.pricingMode === 'subscription' },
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
    base: base.base,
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
  /** O crédito paga a primeira mensalidade inteira: o primeiro mês sai sem cobrança. */
  coversFirstMonth: boolean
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
    base: FamilyCourseCreditBase
  }>,
): Promise<readonly CourseCreditOption[]> {
  const evaluated = await evaluate(deps, {
    accountId: input.accountId,
    familyId: input.familyId,
    coverage: input.coverage,
    orderId: null,
    base: input.base,
  })
  return evaluated.map(({ purchase, source, result }) => ({
    paymentId: purchase.paymentId,
    ownerAccountId: purchase.accountId,
    name: purchase.name,
    accessEndsAt: purchase.accessEndsAt,
    paidCents: source?.paidCents ?? null,
    creditCents: result.ok ? result.creditCents : null,
    unusedCents: result.ok && source ? source.paidCents - result.creditCents : null,
    coversFirstMonth:
      result.ok && familyCourseCreditCoversFirstMonth(result.creditCents, input.base),
    refusal: result.ok
      ? null
      : { reason: result.reason, message: COURSE_CREDIT_REFUSALS[result.reason] },
  }))
}

export type CourseCreditAuthorizationDeps = Readonly<{
  family: Pick<FamilyAuthority, 'courseCreditAdults'>
  courseCredits: CourseCreditFacts
  authorizations: CourseCreditAuthorizations
  clock: () => Date
}>

/**
 * O titular autoriza o outro adulto a usar o crédito do curso dele nesta família. Confere que o
 * curso é avulso, do titular, não estornado e sem crédito em uso, e que os dois são adultos atuais
 * da família, lidos pela autoridade de quem vai contratar (só quem cuida da cobrança contrata).
 * Na hora do pedido tudo é conferido de novo.
 */
export async function grantCourseCreditAuthorization(
  deps: CourseCreditAuthorizationDeps,
  input: Readonly<{
    accountId: string
    familyId: string
    sourcePaymentId: string
    granteeAccountId: string
  }>,
  current?: CurrentFamilyAccountAuthority,
): Promise<Readonly<{ authorization: CourseCreditAuthorization; created: boolean }>> {
  current?.assertAccount(input.accountId)
  if (input.granteeAccountId === input.accountId)
    throw new FamilyOrderValidationError(
      'Quem é titular do curso já usa o crédito sem autorização.',
    )
  const purchase = (await deps.courseCredits.purchases([input.accountId])).find(
    (item) => item.paymentId === input.sourcePaymentId && item.accountId === input.accountId,
  )
  current?.assertCurrent()
  if (!purchase) throw new FamilyOrderValidationError(COURSE_CREDIT_REFUSALS.not_eligible)
  const [source] = (
    await deps.courseCredits.sources([input.accountId], [input.sourcePaymentId])
  ).filter((item) => item.paymentId === input.sourcePaymentId)
  current?.assertCurrent()
  if (!source) throw new FamilyOrderValidationError(COURSE_CREDIT_REFUSALS.not_eligible)
  if (source.ownerAccountId !== input.accountId)
    throw new OrderDependencyUnavailableError(
      'payments',
      'Titular do curso divergente entre Members e Payments.',
    )
  if (source.refunded) throw new FamilyOrderValidationError(COURSE_CREDIT_REFUSALS.refunded)
  if (source.claim) throw new FamilyOrderValidationError(COURSE_CREDIT_REFUSALS.already_used)
  const adults = await deps.family.courseCreditAdults(input.granteeAccountId, input.familyId)
  current?.assertCurrent()
  if (!adults?.includes(input.granteeAccountId) || !adults.includes(input.accountId))
    throw new FamilyOrderValidationError(
      'A autorização vale para o outro adulto da família que contrata a assinatura.',
    )
  const result = await deps.authorizations.grant(
    {
      familyId: input.familyId,
      sourcePaymentId: input.sourcePaymentId,
      ownerAccountId: input.accountId,
      granteeAccountId: input.granteeAccountId,
      now: deps.clock(),
    },
    current,
  )
  current?.assertCurrent()
  return result
}

/** O titular retira a autorização. Pedido já com o crédito reservado segue com o aceite dado. */
export async function revokeCourseCreditAuthorization(
  deps: Pick<CourseCreditAuthorizationDeps, 'authorizations' | 'clock'>,
  input: Readonly<{ accountId: string; familyId: string; sourcePaymentId: string }>,
  current?: CurrentFamilyAccountAuthority,
): Promise<Readonly<{ revoked: boolean }>> {
  current?.assertAccount(input.accountId)
  const revoked = await deps.authorizations.revoke(
    {
      familyId: input.familyId,
      sourcePaymentId: input.sourcePaymentId,
      ownerAccountId: input.accountId,
      now: deps.clock(),
    },
    current,
  )
  current?.assertCurrent()
  return { revoked }
}

export type OwnCourseCreditAuthorizations = Readonly<{
  paymentId: string
  name: string
  accessEndsAt: string | null
  authorizations: readonly Readonly<{
    familyId: string
    granteeAccountId: string
    grantedAt: string
  }>[]
}>

/** Cursos avulsos do titular e as autorizações vivas de cada um (a tela de Minha família). */
export async function ownCourseCreditAuthorizations(
  deps: Pick<CourseCreditAuthorizationDeps, 'courseCredits' | 'authorizations'>,
  input: Readonly<{ accountId: string }>,
  current?: CurrentFamilyAccountAuthority,
): Promise<readonly OwnCourseCreditAuthorizations[]> {
  current?.assertAccount(input.accountId)
  const [purchases, granted] = await Promise.all([
    deps.courseCredits.purchases([input.accountId]),
    deps.authorizations.ofOwner(input.accountId, current),
  ])
  current?.assertCurrent()
  return purchases
    .filter((item) => item.accountId === input.accountId)
    .map((item) => ({
      paymentId: item.paymentId,
      name: item.name,
      accessEndsAt: item.accessEndsAt,
      authorizations: granted
        .filter((entry) => entry.sourcePaymentId === item.paymentId)
        .map((entry) => ({
          familyId: entry.familyId,
          granteeAccountId: entry.granteeAccountId,
          grantedAt: entry.grantedAt,
        })),
    }))
}
