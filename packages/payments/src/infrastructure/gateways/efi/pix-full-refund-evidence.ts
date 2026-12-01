import { z } from 'zod'
import {
  type FullRefundAssessment,
  type NativeFullRefundEvidence,
  NativeFullRefundEvidenceSchema,
  PROVIDER_REFUND_EVIDENCE_LIMIT,
} from '../../../domain/payment/provider-full-refund-evidence'

const money = z.string().regex(/^[0-9]{1,10}\.[0-9]{2}$/)
const instant = z.iso
  .datetime({ offset: true })
  .refine((value) => {
    const date = new Date(value)
    return (
      Number.isFinite(date.getTime()) &&
      date.getUTCFullYear() >= 100 &&
      date.getUTCFullYear() <= 9999
    )
  })
  .transform((value) => new Date(value).toISOString())
const bankId = z.string().regex(/^[a-zA-Z0-9]{32}$/)
const rawSource = z.object({
  txid: z.string().regex(/^[a-zA-Z0-9]{26,35}$/),
  status: z.string(),
  valor: z.object({ original: money }),
  pix: z
    .array(
      z.object({
        endToEndId: bankId,
        txid: z.string().optional(),
        valor: money,
        horario: instant,
        devolucoes: z
          .array(
            z.object({
              id: z.string().regex(/^[a-zA-Z0-9]{1,35}$/),
              rtrId: bankId,
              valor: money,
              status: z.enum(['DEVOLVIDO', 'EM_PROCESSAMENTO', 'NAO_REALIZADO']),
              horario: z
                .object({ solicitacao: instant.optional(), liquidacao: instant.optional() })
                .optional(),
            }),
          )
          .max(PROVIDER_REFUND_EVIDENCE_LIMIT)
          .optional(),
      }),
    )
    .min(1)
    .max(PROVIDER_REFUND_EVIDENCE_LIMIT),
})
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const cents = (value: string) => BigInt(value.replace('.', ''))
function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** A failed assessment never removes the separately qualified negative warning. No network/effects. */
export function assessPixFullRefund(
  raw: unknown,
  expectedTxid: string,
  observedAt: Date,
): FullRefundAssessment {
  if (
    !(observedAt instanceof Date) ||
    !Number.isFinite(observedAt.getTime()) ||
    observedAt.getUTCFullYear() < 100 ||
    observedAt.getUTCFullYear() > 9999
  )
    return { kind: 'UNCONFIRMED', reason: 'TIME_UNAVAILABLE' }
  const checkedAt = observedAt.toISOString()
  if (object(raw) && Array.isArray(raw.pix)) {
    let count = 0
    if (raw.pix.length > PROVIDER_REFUND_EVIDENCE_LIMIT)
      return { kind: 'UNCONFIRMED', reason: 'CAPACITY_EXCEEDED' }
    for (const receipt of raw.pix) {
      if (object(receipt) && Array.isArray(receipt.devolucoes)) count += receipt.devolucoes.length
      if (count > PROVIDER_REFUND_EVIDENCE_LIMIT)
        return { kind: 'UNCONFIRMED', reason: 'CAPACITY_EXCEEDED' }
    }
  }
  const parsed = rawSource.safeParse(raw)
  if (!parsed.success) return { kind: 'UNCONFIRMED', reason: 'EVIDENCE_INVALID' }
  const source = parsed.data
  if (
    source.txid !== expectedTxid ||
    source.status !== 'CONCLUIDA' ||
    cents(source.valor.original) <= 0n
  )
    return { kind: 'UNCONFIRMED', reason: 'SOURCE_UNQUALIFIED' }
  const receipts: NativeFullRefundEvidence['receipts'] = [],
    e2eIds = new Set<string>(),
    rtrIds = new Set<string>()
  let received = 0n,
    returned = 0n
  let last: NativeFullRefundEvidence['receipts'][number]['refunds'][number] | null = null
  for (const receipt of source.pix) {
    if (
      e2eIds.has(receipt.endToEndId) ||
      (receipt.txid !== undefined && receipt.txid !== expectedTxid) ||
      cents(receipt.valor) <= 0n
    )
      return { kind: 'UNCONFIRMED', reason: 'EVIDENCE_INVALID' }
    if (receipt.horario > checkedAt) return { kind: 'UNCONFIRMED', reason: 'TIME_UNAVAILABLE' }
    e2eIds.add(receipt.endToEndId)
    const refunds: NativeFullRefundEvidence['receipts'][number]['refunds'] = [],
      ids = new Set<string>()
    let sum = 0n
    for (const item of receipt.devolucoes ?? []) {
      if (ids.has(item.id) || rtrIds.has(item.rtrId) || cents(item.valor) <= 0n)
        return { kind: 'UNCONFIRMED', reason: 'EVIDENCE_INVALID' }
      ids.add(item.id)
      rtrIds.add(item.rtrId)
      if (item.status !== 'DEVOLVIDO') continue
      const settledAt = item.horario?.liquidacao
      if (!settledAt) return { kind: 'UNCONFIRMED', reason: 'TIME_UNAVAILABLE' }
      if (settledAt > checkedAt) return { kind: 'UNCONFIRMED', reason: 'TIME_UNAVAILABLE' }
      if (
        settledAt < receipt.horario ||
        (item.horario?.solicitacao !== undefined &&
          (item.horario.solicitacao < receipt.horario || item.horario.solicitacao > settledAt))
      )
        return { kind: 'UNCONFIRMED', reason: 'EVIDENCE_INVALID' }
      const refund = {
        id: item.id,
        rtrId: item.rtrId,
        amountInCents: cents(item.valor).toString(),
        settledAt,
      }
      refunds.push(refund)
      sum += cents(item.valor)
      if (
        !last ||
        settledAt > last.settledAt ||
        (settledAt === last.settledAt && refund.rtrId > last.rtrId)
      )
        last = refund
    }
    if (sum > cents(receipt.valor)) return { kind: 'UNCONFIRMED', reason: 'EVIDENCE_INVALID' }
    if (sum < cents(receipt.valor)) return { kind: 'UNCONFIRMED', reason: 'AMOUNT_NOT_FULL' }
    received += cents(receipt.valor)
    returned += sum
    refunds.sort((a, b) => compare(a.settledAt, b.settledAt) || compare(a.rtrId, b.rtrId))
    receipts.push({
      endToEndId: receipt.endToEndId,
      amountInCents: cents(receipt.valor).toString(),
      paidAt: receipt.horario,
      refunds,
    })
  }
  if (received !== cents(source.valor.original) || returned !== received || !last)
    return { kind: 'UNCONFIRMED', reason: 'AMOUNT_NOT_FULL' }
  receipts.sort((a, b) => compare(a.endToEndId, b.endToEndId))
  const evidence = NativeFullRefundEvidenceSchema.safeParse({
    version: 1,
    origin: 'AUTHENTICATED_PROVIDER_DETAIL',
    provider: 'EFI',
    method: 'PIX',
    providerPaymentId: source.txid,
    currency: 'BRL',
    amountInCents: received.toString(),
    providerRefundId: last.rtrId,
    refundedAt: last.settledAt,
    receipts,
  })
  return evidence.success
    ? { kind: 'CONFIRMED', evidence: evidence.data }
    : { kind: 'UNCONFIRMED', reason: 'EVIDENCE_INVALID' }
}
