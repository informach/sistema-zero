import { z } from 'zod'
import { readPlanChangeCredit, readPlanChangeCreditHistory } from '../payment/plan-change-credit'

const evidenceSchema = z.object({
  subscriptionId: z.string().uuid(),
  consumerId: z.string(),
  accountId: z.string().uuid().nullable(),
  orderId: z.string().uuid().nullable(),
  leadId: z.string().uuid().nullable(),
  changeId: z.string().uuid().nullable(),
  idempotencyKey: z.string(),
  creditSourceId: z.string().uuid().nullable(),
  hasFirstChargePricing: z.boolean(),
  walletCredit: z.boolean(),
  sources: z.array(
    z.object({
      id: z.string().uuid(),
      consumerId: z.string(),
      claim: z.unknown(),
      history: z.unknown(),
    }),
  ),
})

/** Carteira prova uso no pedido, não de qual compra saiu o saldo. Ausência de ponte não vira zero. */
export function attributedCourseCreditCount(input: unknown): number | null {
  const parsed = z.array(evidenceSchema).safeParse(input)
  if (!parsed.success) return null
  let count = 0
  for (const evidence of parsed.data) {
    let attributed = false
    try {
      for (const source of evidence.sources) {
        if (source.consumerId !== evidence.consumerId || source.id !== evidence.creditSourceId)
          continue
        const current = readPlanChangeCredit(source.claim ?? undefined)
        const history = readPlanChangeCreditHistory(source.history ?? undefined)
        attributed ||= [...history, ...(current ? [current] : [])].some(
          (claim) =>
            claim.sourcePaymentId === source.id &&
            claim.consumerId === evidence.consumerId &&
            claim.targetSubscriptionId === evidence.subscriptionId &&
            claim.accountId === evidence.accountId &&
            claim.targetLeadId === evidence.leadId &&
            claim.changeId === evidence.changeId &&
            claim.targetIdempotencyKey === evidence.idempotencyKey &&
            claim.state === 'APPLIED',
        )
      }
    } catch {
      return null
    }
    if (attributed) count++
    else if (
      !evidence.orderId ||
      !evidence.accountId ||
      evidence.creditSourceId ||
      evidence.hasFirstChargePricing ||
      evidence.walletCredit
    )
      return null
  }
  return count
}
