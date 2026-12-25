import type { EntitlementStatus } from './entitlement.status'

/**
 * Decisão 5 (24/12/2026), fluxo antigo (matrícula pela compra do lead): o estorno TOTAL de um
 * pagamento revoga, na hora, só o que ele concedeu.
 *
 * - Compra única: as matrículas cuja origem é o próprio pagamento (`source_kind = payment`,
 *   `source_id = paymentId`) são revogadas. Inclui o bônus permanente do Mural da mesma compra.
 * - Assinatura: a matrícula é uma linha por assinatura e produto, estendida a cada ciclo; ela não
 *   guarda o período de cada ciclo. Com o período do ciclo estornado (conferido pelo Payments), o
 *   acesso volta a terminar no começo dele (os ciclos anteriores terminavam ali) ou é revogado se
 *   esse começo já passou. Se a matrícula vai além do fim do ciclo estornado mais a carência
 *   (houve ciclo pago depois dele) ou o período não é conhecido, nada muda: vai para conferência.
 *
 * Só matrícula ATIVA e ainda vigente muda: a vencida já terminou (revogá-la agora esticaria o
 * "até a revogação" das leituras que contam a revogação como fim).
 */
export type RefundableEntitlement = Readonly<{
  id: string
  userId: string
  /** Só `active` vigente muda; `pending` (compra ainda não confirmada) e as encerradas, não. */
  status: EntitlementStatus
  sourceKind: string
  sourceId: string
  subscriptionId: string | null
  expiresAt: Date | null
}>

export type PaymentRefundInput = Readonly<{
  paymentId: string
  subscriptionId: string | null
  period: Readonly<{ startsAt: Date; endsAt: Date }> | null
}>

export type PaymentRefundPlan = Readonly<{
  outcome: 'revoked' | 'cut' | 'unchanged' | 'review' | 'not_found'
  reason: string | null
  revoke: readonly string[]
  cutTo: readonly Readonly<{ id: string; expiresAt: Date }>[]
  userIds: readonly string[]
}>

const DAY_MS = 86_400_000

export function paymentRefundPlan(
  rows: readonly RefundableEntitlement[],
  input: PaymentRefundInput,
  now: Date,
  graceDays: number,
): PaymentRefundPlan {
  const at = now.getTime()
  const vigent = (row: RefundableEntitlement) =>
    row.status === 'active' && (row.expiresAt === null || row.expiresAt.getTime() > at)
  const oneTime = rows.filter(
    (row) => row.sourceKind === 'payment' && row.sourceId === input.paymentId,
  )
  const subscription = input.subscriptionId
    ? rows.filter((row) => row.subscriptionId === input.subscriptionId)
    : []
  if (!oneTime.length && !subscription.length)
    return { outcome: 'not_found', reason: null, revoke: [], cutTo: [], userIds: [] }

  const revoke = oneTime.filter(vigent).map((row) => row.id)
  const cutTo: { id: string; expiresAt: Date }[] = []
  let reason: string | null = null
  const current = subscription.filter(vigent)
  if (current.length) {
    if (!input.period)
      reason =
        'Ciclo da assinatura sem período conferido no Payments; o estorno precisa de conferência.'
    else {
      const limit = input.period.endsAt.getTime() + graceDays * DAY_MS
      if (current.some((row) => row.expiresAt === null || row.expiresAt.getTime() > limit))
        reason =
          'Há ciclo pago depois do estornado na mesma matrícula; revogar só este pagamento precisa de conferência.'
      else {
        const cut = input.period.startsAt.getTime()
        if (cut <= at) revoke.push(...current.map((row) => row.id))
        else
          for (const row of current)
            if (row.expiresAt === null || row.expiresAt.getTime() > cut)
              cutTo.push({ id: row.id, expiresAt: new Date(cut) })
      }
    }
  }
  const touched = new Set([...revoke, ...cutTo.map((item) => item.id)])
  const userIds = [...new Set(rows.filter((row) => touched.has(row.id)).map((row) => row.userId))]
  const outcome = reason ? 'review' : revoke.length ? 'revoked' : cutTo.length ? 'cut' : 'unchanged'
  return { outcome, reason, revoke, cutTo, userIds }
}
