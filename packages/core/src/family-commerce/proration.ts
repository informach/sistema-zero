import { z } from 'zod'
import { CentsSchema, InstantSchema } from '../contracts'
import { saoPauloDayKey } from '../time/sao-paulo'

/**
 * Proporcionalidade e devolução por componente (proposta Família de 03/12/2026).
 *
 * - A criança extra que entra numa base em andamento paga a fração dos dias restantes sobre o
 *   período cheio de referência da base, com o mesmo término.
 * - Saída antecipada devolve, por componente, o valor efetivamente pago × a fração não usada do
 *   intervalo que AQUELE componente comprou (o extra de seis meses não usa o denominador anual).
 * - Dias são dias civis no fuso do contrato (São Paulo), contados pelas datas reais: ano bissexto
 *   entra sozinho, sem 365 como constante. Arredonda em centavos UMA vez por componente, meio para
 *   cima. A memória de cálculo guarda datas, valores e frações para o recibo e o suporte.
 */
export const FAMILY_CONTRACT_TIME_ZONE = 'America/Sao_Paulo'

export class FamilyProrationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FamilyProrationError'
  }
}

const DAY_MS = 86_400_000

function instant(value: string, label: string): Date {
  const parsed = new Date(value)
  if (!Number.isFinite(parsed.getTime())) throw new FamilyProrationError(`${label} inválido.`)
  return parsed
}

function cents(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new FamilyProrationError(`${label} precisa ser um inteiro de centavos não negativo.`)
  return value
}

/** Dias civis de São Paulo entre dois instantes (fim exclusivo); nunca negativo. */
export function contractDaysBetween(start: string, end: string): number {
  const from = Date.parse(`${saoPauloDayKey(instant(start, 'Início'))}T00:00:00.000Z`)
  const to = Date.parse(`${saoPauloDayKey(instant(end, 'Fim'))}T00:00:00.000Z`)
  return Math.max(0, Math.round((to - from) / DAY_MS))
}

/** `amount × numerator ÷ denominator`, arredondado meio para cima, em inteiros exatos. */
function halfUpFraction(amount: number, numerator: number, denominator: number): number {
  const scaled = BigInt(amount) * BigInt(numerator) * 2n + BigInt(denominator)
  return Number(scaled / (BigInt(denominator) * 2n))
}

const dayCount = z.number().int().min(1).max(100_000)

/**
 * Memória de cálculo congelada na cotação e no recibo. A conta é refeita na validação: um valor
 * que não sai das próprias datas e do preço de referência é recusado.
 */
export const ProrationMemorySchema = z
  .strictObject({
    kind: z.literal('remaining_days'),
    timeZone: z.literal(FAMILY_CONTRACT_TIME_ZONE),
    referenceCents: CentsSchema,
    referenceStart: InstantSchema,
    referenceEnd: InstantSchema,
    componentStart: InstantSchema,
    referenceDays: dayCount,
    remainingDays: dayCount,
    chargedCents: CentsSchema,
  })
  .superRefine((memory, ctx) => {
    let expected: ProrationMemory | null = null
    try {
      expected = prorateByRemainingDays(memory)
    } catch {}
    if (
      !expected ||
      expected.referenceDays !== memory.referenceDays ||
      expected.remainingDays !== memory.remainingDays ||
      expected.chargedCents !== memory.chargedCents
    )
      ctx.addIssue({ code: 'custom', message: 'Memória de cálculo divergente das datas.' })
  })
  .readonly()
export type ProrationMemory = Readonly<{
  kind: 'remaining_days'
  timeZone: typeof FAMILY_CONTRACT_TIME_ZONE
  referenceCents: number
  referenceStart: string
  referenceEnd: string
  componentStart: string
  referenceDays: number
  remainingDays: number
  chargedCents: number
}>

/**
 * Valor de um componente que entra no meio do período da base: a fração dos dias restantes
 * (da entrada ao fim da base) sobre os dias do período cheio de referência. Entrada antes do
 * início cobra o período cheio; entrada no fim ou depois não tem o que cobrar e é recusada.
 */
export function prorateByRemainingDays(
  input: Readonly<{
    referenceCents: number
    referenceStart: string
    referenceEnd: string
    componentStart: string
  }>,
): ProrationMemory {
  const referenceCents = cents(input.referenceCents, 'Preço de referência')
  const referenceDays = contractDaysBetween(input.referenceStart, input.referenceEnd)
  if (referenceDays === 0) throw new FamilyProrationError('Período de referência vazio.')
  const remainingDays = Math.min(
    referenceDays,
    contractDaysBetween(input.componentStart, input.referenceEnd),
  )
  if (remainingDays === 0)
    throw new FamilyProrationError('O período da base já terminou; não há dias para cobrar.')
  return Object.freeze({
    kind: 'remaining_days',
    timeZone: FAMILY_CONTRACT_TIME_ZONE,
    referenceCents,
    referenceStart: instant(input.referenceStart, 'Início').toISOString(),
    referenceEnd: instant(input.referenceEnd, 'Fim').toISOString(),
    componentStart: instant(input.componentStart, 'Entrada').toISOString(),
    referenceDays,
    remainingDays,
    chargedCents: halfUpFraction(referenceCents, remainingDays, referenceDays),
  })
}

export type RefundMemory = Readonly<{
  kind: 'unused_days'
  timeZone: typeof FAMILY_CONTRACT_TIME_ZONE
  paidCents: number
  alreadyRefundedCents: number
  purchasedStart: string
  purchasedEnd: string
  exitAt: string
  purchasedDays: number
  unusedDays: number
  /** Valor da fração antes do teto do saldo ainda não devolvido. */
  proportionalCents: number
  refundCents: number
}>

/**
 * Devolução da saída antecipada de UM componente: o que ele efetivamente pagou (após descontos e
 * créditos) × os dias não usados do intervalo que ele comprou, limitada ao saldo ainda não
 * devolvido desse componente. Saída antes do início devolve o pago; depois do fim, nada.
 */
export function refundUnusedDays(
  input: Readonly<{
    paidCents: number
    alreadyRefundedCents?: number
    purchasedStart: string
    purchasedEnd: string
    exitAt: string
  }>,
): RefundMemory {
  const paidCents = cents(input.paidCents, 'Valor pago')
  const alreadyRefundedCents = cents(input.alreadyRefundedCents ?? 0, 'Valor já devolvido')
  if (alreadyRefundedCents > paidCents)
    throw new FamilyProrationError('A devolução registrada passa do valor pago.')
  const purchasedDays = contractDaysBetween(input.purchasedStart, input.purchasedEnd)
  if (purchasedDays === 0) throw new FamilyProrationError('Período comprado vazio.')
  const unusedDays = Math.min(purchasedDays, contractDaysBetween(input.exitAt, input.purchasedEnd))
  const proportionalCents = halfUpFraction(paidCents, unusedDays, purchasedDays)
  return Object.freeze({
    kind: 'unused_days',
    timeZone: FAMILY_CONTRACT_TIME_ZONE,
    paidCents,
    alreadyRefundedCents,
    purchasedStart: instant(input.purchasedStart, 'Início').toISOString(),
    purchasedEnd: instant(input.purchasedEnd, 'Fim').toISOString(),
    exitAt: instant(input.exitAt, 'Saída').toISOString(),
    purchasedDays,
    unusedDays,
    proportionalCents,
    refundCents: Math.min(proportionalCents, paidCents - alreadyRefundedCents),
  })
}
