import { z } from 'zod'

const errorEnvelope = z.object({
  error: z.object({ code: z.string(), message: z.string().optional() }),
  paymentCreation: z.literal('not_started').optional(),
})

/** Somente falhas em que Payments comprova ausência de criação financeira.
 * Recusa do banco com paymentId é um recibo; timeout/PROVIDER_ERROR e 409 incerto nunca liberam a intenção.
 */
const PRE_CREATION_REJECTIONS = new Set([
  'VALIDATION_ERROR',
  'PARSE_ERROR',
  'CARD_DATA_INCOMPLETE',
  'SUBSCRIPTION_DATA_INCOMPLETE',
  'BOLETO_DATA_INCOMPLETE',
  'UNSUPPORTED_PAYMENT_METHOD',
])

/** Lê o erro do Payments e diz se ele prova que nenhuma cobrança foi criada. */
export function readPaymentError(status: number, body: unknown) {
  const parsed = errorEnvelope.safeParse(body)
  const code = parsed.success ? parsed.data.error.code : ''
  return {
    parsed: parsed.success,
    code,
    message: parsed.success ? parsed.data.error.message : undefined,
    notCreated:
      parsed.success &&
      parsed.data.paymentCreation === 'not_started' &&
      (([400, 422].includes(status) && PRE_CREATION_REJECTIONS.has(code)) ||
        (status === 409 && code === 'CREDIT_SOURCE_BUSY')),
  }
}
