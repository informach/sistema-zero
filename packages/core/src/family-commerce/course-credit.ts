import { z } from 'zod'
import { InstantSchema } from '../contracts'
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
  /** A base cotada depois do cupom, em centavos (o teto; extras ficam de fora). */
  baseNetCents: number
  /** Desconto de cupom já aplicado na base (0 sem cupom). */
  couponCents: number
  /** A oferta autoriza explicitamente somar cupom e crédito. */
  couponStackingAllowed: boolean
  now: Date | string
}>

export type FamilyCourseCreditRefusal =
  | 'not_eligible'
  | 'coupon_not_stackable'
  | 'not_first_subscription'
  | 'not_settled'
  | 'refunded'
  | 'already_used'
  | 'expired'
  | 'not_family_adult'
  | 'owner_authorization_required'
  | 'nothing_to_credit'

export type FamilyCourseCredit =
  | Readonly<{ ok: true; creditCents: number; expiresAt: string | null }>
  | Readonly<{ ok: false; reason: FamilyCourseCreditRefusal }>

function cents(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError(`${label} inválido.`)
  return value
}

export function familyCourseCredit(input: FamilyCourseCreditInput): FamilyCourseCredit {
  const paid = cents(input.source.paidCents, 'Valor pago')
  const base = cents(input.baseNetCents, 'Valor da base')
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
  const creditCents = Math.min(paid, base)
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
