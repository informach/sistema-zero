import type { FamilyPlanCheckoutChange } from '@sistemazero/core/family-plan'

/**
 * As leituras puras e sem `zod` que sobraram da tela Planos do Kids (lote 15), que saiu no corte
 * da área dos pais (camadas 3 e 3b): o valor da troca no estado do checkout e o envelope de erro
 * dos serviços. A forma é a do `@sistemazero/core/family-plan`; quem decide cada número é o funil.
 */

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}
const text = (value: unknown): value is string => typeof value === 'string'
const textOrNull = (value: unknown): value is string | null => value === null || text(value)
const count = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

/** O valor da troca na hora no estado do checkout (`planChange`); fora da forma, nada. */
export function readPlanChange(value: unknown): FamilyPlanCheckoutChange | null {
  const v = record(value)
  if (
    !v ||
    !textOrNull(v.changeId) ||
    !count(v.creditCents) ||
    !count(v.firstChargeCents) ||
    !count(v.listPriceCents) ||
    !text(v.recurringFrom) ||
    !text(v.fromOfferSlug)
  )
    return null
  return {
    changeId: v.changeId,
    creditCents: v.creditCents,
    firstChargeCents: v.firstChargeCents,
    listPriceCents: v.listPriceCents,
    recurringFrom: v.recurringFrom,
    fromOfferSlug: v.fromOfferSlug,
  }
}

/** O código e a frase de um envelope `{error: {code, message}}` (o que não for texto fica de fora). */
export function upstreamError(body: unknown): { code?: string; message?: string } {
  const error = record(record(body)?.error)
  const code = error?.code
  const message = error?.message
  return { code: text(code) ? code : undefined, message: text(message) ? message : undefined }
}
