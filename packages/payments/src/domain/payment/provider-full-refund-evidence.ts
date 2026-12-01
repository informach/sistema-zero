import { z } from 'zod'

export const PROVIDER_REFUND_EVIDENCE_LIMIT = 100
// Pix API: up to ten decimal digits in reais plus exactly two cents.
const centsPattern = /^[1-9][0-9]{0,11}$/
const cents = z.string().regex(centsPattern)
const bankId = z.string().regex(/^[a-zA-Z0-9]{32}$/)
const instant = z.iso.datetime({ precision: 3 }).refine((value) => {
  const date = new Date(value)
  return (
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() >= 100 &&
    date.getUTCFullYear() <= 9999 &&
    date.toISOString() === value
  )
})
const refund = z.strictObject({
  id: z.string().regex(/^[a-zA-Z0-9]{1,35}$/),
  rtrId: bankId,
  amountInCents: cents,
  settledAt: instant,
})

/** Native monetary evidence only. Shape/integrity are not authentication or local ownership. */
export const NativeFullRefundEvidenceSchema = z
  .strictObject({
    version: z.literal(1),
    origin: z.literal('AUTHENTICATED_PROVIDER_DETAIL'),
    provider: z.literal('EFI'),
    method: z.literal('PIX'),
    providerPaymentId: z.string().regex(/^[a-zA-Z0-9]{26,35}$/),
    currency: z.literal('BRL'),
    amountInCents: cents,
    /** A real bank return id at the last liquidation, not a synthetic id for the summed set. */
    providerRefundId: bankId,
    refundedAt: instant,
    receipts: z
      .array(
        z.strictObject({
          endToEndId: bankId,
          amountInCents: cents,
          paidAt: instant,
          refunds: z.array(refund).min(1).max(PROVIDER_REFUND_EVIDENCE_LIMIT),
        }),
      )
      .min(1)
      .max(PROVIDER_REFUND_EVIDENCE_LIMIT),
  })
  .superRefine((value, ctx) => {
    // Regex issues are continuable in Zod: never pass an invalid persisted string to BigInt.
    if (
      !centsPattern.test(value.amountInCents) ||
      value.receipts.some(
        (receipt) =>
          !centsPattern.test(receipt.amountInCents) ||
          receipt.refunds.some((item) => !centsPattern.test(item.amountInCents)),
      )
    )
      return
    const receipts = new Set<string>(),
      rtrIds = new Set<string>()
    let received = 0n,
      returned = 0n,
      count = 0,
      last: z.infer<typeof refund> | null = null,
      invalid = false
    for (const receipt of value.receipts) {
      if (receipts.has(receipt.endToEndId)) invalid = true
      receipts.add(receipt.endToEndId)
      received += BigInt(receipt.amountInCents)
      const ids = new Set<string>()
      let sum = 0n
      for (const item of receipt.refunds) {
        if (ids.has(item.id) || rtrIds.has(item.rtrId) || item.settledAt < receipt.paidAt)
          invalid = true
        ids.add(item.id)
        rtrIds.add(item.rtrId)
        sum += BigInt(item.amountInCents)
        count++
        if (
          !last ||
          item.settledAt > last.settledAt ||
          (item.settledAt === last.settledAt && item.rtrId > last.rtrId)
        )
          last = item
      }
      if (sum !== BigInt(receipt.amountInCents)) invalid = true
      returned += sum
    }
    if (
      invalid ||
      count > PROVIDER_REFUND_EVIDENCE_LIMIT ||
      received !== BigInt(value.amountInCents) ||
      returned !== received ||
      !last ||
      value.refundedAt !== last.settledAt ||
      value.providerRefundId !== last.rtrId
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A prova não confirma uma devolução integral da fonte.',
      })
  })
export type NativeFullRefundEvidence = z.infer<typeof NativeFullRefundEvidenceSchema>
export type FullRefundAssessment =
  | { kind: 'CONFIRMED'; evidence: NativeFullRefundEvidence }
  | {
      kind: 'UNCONFIRMED'
      reason:
        | 'SOURCE_UNQUALIFIED'
        | 'EVIDENCE_INVALID'
        | 'AMOUNT_NOT_FULL'
        | 'TIME_UNAVAILABLE'
        | 'CAPACITY_EXCEEDED'
    }
