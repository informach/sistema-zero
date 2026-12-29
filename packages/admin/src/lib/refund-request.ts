import { z } from 'zod'

/** Conferência do pedido da família que já usou o crédito deste curso (proposta Família). */
export interface CourseCreditRefundAcknowledgmentInput {
  courseCreditAcknowledgment: { claimId: string; orderId: string }
}

const RefundBody = z.strictObject({
  courseCreditAcknowledgment: z.strictObject({ claimId: z.uuid(), orderId: z.uuid() }),
})

/**
 * Corpo do estorno: vazio é o estorno de sempre; com corpo, só a conferência do curso cujo crédito
 * já foi usado. Qualquer outra coisa é recusada antes de ir ao gateway.
 */
export function readRefundRequest(
  raw: string,
):
  | { kind: 'plain' }
  | { kind: 'acknowledged'; body: CourseCreditRefundAcknowledgmentInput }
  | { kind: 'invalid' } {
  if (!raw.trim()) return { kind: 'plain' }
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return { kind: 'invalid' }
  }
  const parsed = RefundBody.safeParse(json)
  return parsed.success ? { kind: 'acknowledged', body: parsed.data } : { kind: 'invalid' }
}
