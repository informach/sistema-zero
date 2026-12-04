import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS } from '../family-plan'
import { IdentityUuidSchema } from '../identity'

/**
 * Crédito do curso avulso (proposta Família, "Regra proposta do crédito"; tabela oficial
 * `standalone_course_credit`: um curso avulso, teto na primeira base antes das extras, uso único).
 *
 * - Um único curso avulso elegível, na PRIMEIRA assinatura da família.
 * - Cupom só acumula se a oferta autorizar explicitamente; aí o crédito incide sobre a base
 *   restante depois do cupom.
 * - Pagamento liquidado e não estornado, de titularidade de um dos dois adultos confirmados da
 *   família; se quem contrata é o outro adulto, o titular autoriza o uso.
 * - O valor é o que foi efetivamente pago pelo curso (sem recálculo pelo preço novo), dentro do
 *   prazo original do curso, limitado à base restante depois do cupom (nunca negativa) e nunca às
 *   extras: "a primeira mensalidade sai por R$ 100" com um curso de R$ 197 e uma base de R$ 297.
 *   Crédito que cobre a mensalidade inteira zera o primeiro mês, sem captura fictícia: o mês vira
 *   um período de um mês financiado só pelo crédito (`familyCourseCreditCents`).
 * - Uma aquisição gera no máximo um crédito; o Payments reserva com origem identificada e aplica
 *   uma vez. Estorno do avulso invalida o crédito não usado.
 *
 * Função pura: os fatos vêm de quem é dono de cada um (Payments: pagamento e estorno; Members:
 * prazo do curso; Auth: adultos confirmados; funil: primeira assinatura e base cotada).
 */
export type FamilyCourseCreditSource = Readonly<{
  /** Pagamento do curso avulso (a origem do crédito). */
  paymentId: string
  /** A compra é de um curso avulso (não assinatura, biblioteca, oficina ou outro produto). */
  standaloneCourse: boolean
  /** Conta titular da compra. */
  ownerAccountId: string
  /** Valor efetivamente pago pelo curso, em centavos. */
  paidCents: number
  settled: boolean
  refunded: boolean
  /** Fim do prazo original do curso; `null` quando o curso é vitalício. */
  accessEndsAt: string | null
  /** O curso já gerou crédito usado (ou reservado) em outro pedido. */
  alreadyUsed: boolean
}>

export type FamilyCourseCreditInput = Readonly<{
  source: FamilyCourseCreditSource
  /** Adultos confirmados da família (no máximo dois). */
  confirmedAdultIds: readonly string[]
  /** Quem está contratando a assinatura. */
  buyerAccountId: string
  /** O titular autorizou o uso pelo outro adulto. */
  ownerAuthorized: boolean
  /** É a primeira assinatura da família (nenhuma base anterior, paga ou zerada). */
  firstSubscription: boolean
  /** A base cotada depois do cupom (extras ficam de fora) e se é a mensal. */
  base: FamilyCourseCreditBase
  /** Desconto de cupom já aplicado na base (0 sem cupom). */
  couponCents: number
  /** A oferta autoriza explicitamente somar cupom e crédito. */
  couponStackingAllowed: boolean
  now: Date | string
}>

/** Por que um curso avulso não gera crédito (a tela mostra a frase; o código vai no contrato). */
export const FAMILY_COURSE_CREDIT_REFUSALS = [
  'not_eligible',
  'coupon_not_stackable',
  'not_first_subscription',
  'not_settled',
  'refunded',
  'already_used',
  'expired',
  'not_family_adult',
  'owner_authorization_required',
  'nothing_to_credit',
] as const
export type FamilyCourseCreditRefusal = (typeof FAMILY_COURSE_CREDIT_REFUSALS)[number]

export type FamilyCourseCredit =
  | Readonly<{ ok: true; creditCents: number; expiresAt: string | null }>
  | Readonly<{ ok: false; reason: FamilyCourseCreditRefusal }>

function cents(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError(`${label} inválido.`)
  return value
}

/** A base cotada que recebe o crédito: valor depois do cupom e se é a mensal. */
export type FamilyCourseCreditBase = Readonly<{ netCents: number; recurring: boolean }>

/**
 * Quanto do valor pago abate a base (proposta Família, "Crédito elegível pode zerar a primeira base
 * mensal (teto de R$ 297) ou a base de 12 meses (teto de R$ 3.190)"). Nos 12 meses, até a base
 * inteira. No mensal, ou o crédito cobre a primeira mensalidade inteira (o mês sai sem cobrança,
 * financiado só pelo crédito), ou a primeira cobrança vai ao cartão e não fica abaixo do mínimo da
 * operadora (o mesmo da troca de plano, `PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS`: o Payments recusa
 * primeira cobrança abaixo de R$ 3). Um valor pago que deixaria menos que isso abate só até o
 * mínimo, e a parte não aproveitada aparece antes do aceite. As cobranças seguintes do mensal são
 * sempre o preço cheio.
 */
export function familyCourseCreditCents(paidCents: number, base: FamilyCourseCreditBase): number {
  const paid = cents(paidCents, 'Valor pago')
  const net = cents(base.netCents, 'Valor da base')
  const credit = Math.min(paid, net)
  if (!base.recurring || credit === net) return credit
  return Math.max(0, Math.min(credit, net - PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS))
}

/** O crédito cobre a primeira mensalidade inteira: o primeiro mês sai sem cobrança. */
export function familyCourseCreditCoversFirstMonth(
  creditCents: number,
  base: FamilyCourseCreditBase,
): boolean {
  const net = cents(base.netCents, 'Valor da base')
  return base.recurring && net > 0 && cents(creditCents, 'Crédito') === net
}

/** O valor de crédito cabe na base pela mesma régua de `familyCourseCreditCents`. */
export function familyCourseCreditFitsBase(
  creditCents: number,
  base: FamilyCourseCreditBase,
): boolean {
  const credit = cents(creditCents, 'Crédito')
  const net = cents(base.netCents, 'Valor da base')
  if (credit === 0 || credit > net) return false
  return !base.recurring || credit === net || credit <= net - PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS
}

/**
 * Autorização do titular ("Se quem contrata for o outro adulto, o titular autoriza o uso do
 * benefício"): o titular de UM curso permite que o outro adulto de UMA família use o crédito dele.
 * Vale só para aquela família, aquele pagamento e aquele adulto; revogada deixa de existir. Os
 * dois continuam precisando estar entre os adultos confirmados na hora do pedido (regra acima):
 * a autorização nunca transfere o crédito para outra família nem muda a propriedade do curso.
 */
export type CourseCreditAuthorizationFact = Readonly<{
  familyId: string
  sourcePaymentId: string
  ownerAccountId: string
  granteeAccountId: string
}>

/** `ownerAuthorized` da regra: o próprio titular contrata, ou há a autorização viva exata. */
export function courseCreditOwnerAuthorized(
  input: Readonly<{
    familyId: string
    sourcePaymentId: string
    ownerAccountId: string
    buyerAccountId: string
    authorizations: readonly CourseCreditAuthorizationFact[]
  }>,
): boolean {
  if (input.buyerAccountId === input.ownerAccountId) return true
  return input.authorizations.some(
    (item) =>
      item.familyId === input.familyId &&
      item.sourcePaymentId === input.sourcePaymentId &&
      item.ownerAccountId === input.ownerAccountId &&
      item.granteeAccountId === input.buyerAccountId,
  )
}

export function familyCourseCredit(input: FamilyCourseCreditInput): FamilyCourseCredit {
  const paid = cents(input.source.paidCents, 'Valor pago')
  cents(input.base.netCents, 'Valor da base')
  const coupon = cents(input.couponCents, 'Cupom')
  const now = Date.parse(typeof input.now === 'string' ? input.now : input.now.toISOString())
  if (!Number.isFinite(now)) throw new RangeError('Instante inválido.')
  const { source } = input
  if (!source.standaloneCourse) return { ok: false, reason: 'not_eligible' }
  if (!input.firstSubscription) return { ok: false, reason: 'not_first_subscription' }
  if (coupon > 0 && !input.couponStackingAllowed)
    return { ok: false, reason: 'coupon_not_stackable' }
  if (source.refunded) return { ok: false, reason: 'refunded' }
  if (!source.settled) return { ok: false, reason: 'not_settled' }
  if (source.alreadyUsed) return { ok: false, reason: 'already_used' }
  if (source.accessEndsAt !== null) {
    const end = Date.parse(source.accessEndsAt)
    if (!Number.isFinite(end)) throw new RangeError('Prazo do curso inválido.')
    if (now >= end) return { ok: false, reason: 'expired' }
  }
  if (!input.confirmedAdultIds.includes(source.ownerAccountId))
    return { ok: false, reason: 'not_family_adult' }
  if (!input.confirmedAdultIds.includes(input.buyerAccountId))
    return { ok: false, reason: 'not_family_adult' }
  if (input.buyerAccountId !== source.ownerAccountId && !input.ownerAuthorized)
    return { ok: false, reason: 'owner_authorization_required' }
  const creditCents = familyCourseCreditCents(paid, input.base)
  if (creditCents === 0) return { ok: false, reason: 'nothing_to_credit' }
  return {
    ok: true,
    creditCents,
    expiresAt: source.accessEndsAt === null ? null : new Date(source.accessEndsAt).toISOString(),
  }
}

/**
 * Cursos avulsos comprados pelos adultos da família, lidos no Members (`POST
 * /members/internal/commerce/standalone-courses`, só o funil): matrícula de curso ATIVA vinda de
 * PAGAMENTO, sem assinatura, sem instituição. Um item por pagamento (a origem do crédito); o prazo
 * é o maior fim entre os cursos do pagamento (`null` se algum é vitalício). Não diz se o pagamento
 * foi estornado nem quanto foi pago: isso é do Payments.
 */
export const StandaloneCoursePurchasesRequestSchema = z.strictObject({
  accountIds: z.array(IdentityUuidSchema).min(1).max(2),
})
export type StandaloneCoursePurchasesRequest = z.infer<
  typeof StandaloneCoursePurchasesRequestSchema
>

export const StandaloneCoursePurchaseSchema = z.strictObject({
  paymentId: z.string().trim().min(1).max(200),
  accountId: IdentityUuidSchema,
  offerId: IdentityUuidSchema.nullable(),
  offerSlug: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(500),
  accessEndsAt: InstantSchema.nullable(),
})
export type StandaloneCoursePurchase = z.infer<typeof StandaloneCoursePurchaseSchema>

export const StandaloneCoursePurchasesResponseSchema = z.strictObject({
  asOf: InstantSchema,
  courses: z.array(StandaloneCoursePurchaseSchema).max(500),
})
export type StandaloneCoursePurchasesResponse = z.infer<
  typeof StandaloneCoursePurchasesResponseSchema
>

/**
 * Payments ↔ funil: o crédito do curso avulso reservado no PRÓPRIO pagamento do curso (uma
 * compra, um crédito; uma família, um crédito). Rotas `/payments/course-credits*`, só o funil.
 */
const positiveSafeCents = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER)

export const CourseCreditSourcesRequestSchema = z.strictObject({
  accountIds: z.array(IdentityUuidSchema).min(1).max(2),
  paymentIds: z
    .array(IdentityUuidSchema)
    .min(1)
    .max(50)
    .refine((ids) => new Set(ids).size === ids.length, 'Pagamento repetido.'),
})
export type CourseCreditSourcesRequest = z.infer<typeof CourseCreditSourcesRequestSchema>

export const COURSE_CREDIT_STATES = ['reserved', 'executing', 'applied', 'released'] as const
export const COURSE_CREDIT_RELEASE_REASONS = [
  'BEFORE_TARGET_EXECUTION',
  'TARGETS_UNPAID',
  'SOURCE_REFUNDED',
] as const

export const CourseCreditClaimViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    operationId: IdentityUuidSchema,
    orderId: IdentityUuidSchema,
    familyId: IdentityUuidSchema,
    sourcePaymentId: IdentityUuidSchema,
    ownerAccountId: IdentityUuidSchema,
    buyerAccountId: IdentityUuidSchema,
    amountCents: positiveSafeCents,
    state: z.enum(COURSE_CREDIT_STATES),
    releaseReason: z.enum(COURSE_CREDIT_RELEASE_REASONS).nullable(),
    createdAt: InstantSchema,
    updatedAt: InstantSchema,
  })
  .refine(
    (value) => (value.state === 'released') === (value.releaseReason !== null),
    'Motivo da devolução incoerente.',
  )
  .readonly()
export type CourseCreditClaimView = z.infer<typeof CourseCreditClaimViewSchema>

export const CourseCreditSourceFactSchema = z.strictObject({
  paymentId: IdentityUuidSchema,
  ownerAccountId: IdentityUuidSchema,
  paidCents: positiveSafeCents,
  settled: z.boolean(),
  /** Estornado ou com estorno em andamento: o crédito não usado deixa de valer. */
  refunded: z.boolean(),
  /** Reserva viva (não devolvida) deste pagamento, de qualquer pedido. */
  claim: CourseCreditClaimViewSchema.nullable(),
})
export type CourseCreditSourceFact = z.infer<typeof CourseCreditSourceFactSchema>
export const CourseCreditSourcesResponseSchema = z.strictObject({
  sources: z.array(CourseCreditSourceFactSchema).max(50),
})

export const CourseCreditReserveCommandSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  orderId: IdentityUuidSchema,
  familyId: IdentityUuidSchema,
  sourcePaymentId: IdentityUuidSchema,
  buyerAccountId: IdentityUuidSchema,
  amountCents: positiveSafeCents,
})
export type CourseCreditReserveCommand = z.infer<typeof CourseCreditReserveCommandSchema>

export const CourseCreditTargetInputSchema = z.strictObject({
  idempotencyKey: z.string().trim().min(1).max(200),
  chargeId: IdentityUuidSchema,
})
export type CourseCreditTargetInput = z.infer<typeof CourseCreditTargetInputSchema>
export const CourseCreditStartCommandSchema = z.strictObject({
  targets: z
    .array(CourseCreditTargetInputSchema)
    .min(1)
    .max(10)
    .refine(
      (items) =>
        new Set(items.map((item) => item.idempotencyKey)).size === items.length &&
        new Set(items.map((item) => item.chargeId)).size === items.length,
      'Cobrança repetida.',
    ),
})
export const CourseCreditApplyCommandSchema = z.strictObject({ zeroCharge: z.boolean() })
export const CourseCreditReceiptSchema = z.strictObject({ claim: CourseCreditClaimViewSchema })
export type CourseCreditReceipt = z.infer<typeof CourseCreditReceiptSchema>
