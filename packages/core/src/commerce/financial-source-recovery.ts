import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import {
  FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES,
  FinancialPurchaseDeliverySchema,
} from './financial-purchase-delivery'
import { FinancialSourceReferenceSchema } from './financial-source-snapshot'

export const FINANCIAL_SOURCE_RECOVERY_MAX_BYTES = FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES + 256

/** Private lookup by Payments identity. Neither the caller nor the result invents a buyer. */
export const FinancialSourceRecoveryRequestSchema = z.strictObject({
  reference: FinancialSourceReferenceSchema,
})

/** A recovered commercial contract is input to reconciliation, never an access permission. */
export const FinancialSourceRecoveryResultSchema = z
  .discriminatedUnion('status', [
    z.strictObject({
      version: z.literal(1),
      status: z.enum(['original-required', 'source-binding-required', 'buyer-required']),
      reference: FinancialSourceReferenceSchema,
    }),
    z.strictObject({
      version: z.literal(1),
      status: z.literal('resolved'),
      accountId: IdentityUuidSchema,
      receipt: FinancialPurchaseDeliverySchema,
    }),
  ])
  .superRefine((result, ctx) => {
    if (
      new TextEncoder().encode(JSON.stringify(result)).byteLength >
      FINANCIAL_SOURCE_RECOVERY_MAX_BYTES
    )
      ctx.addIssue({ code: 'custom', message: 'O contrato recuperado excede o limite.' })
  })

export type FinancialSourceRecoveryRequest = z.infer<typeof FinancialSourceRecoveryRequestSchema>
export type FinancialSourceRecoveryResult = z.infer<typeof FinancialSourceRecoveryResultSchema>

/** Structural and correlation checks only. The consumer must obtain fresh money/Auth evidence. */
export function readFinancialSourceRecoveryResult(
  value: unknown,
  request: FinancialSourceRecoveryRequest,
  expectedConsumerId: string,
): FinancialSourceRecoveryResult {
  const requested = FinancialSourceRecoveryRequestSchema.parse(request).reference,
    result = FinancialSourceRecoveryResultSchema.parse(value),
    current = result.status === 'resolved' ? result.receipt.reference : result.reference
  if (
    !expectedConsumerId ||
    requested.consumerId !== expectedConsumerId ||
    current.consumerId !== expectedConsumerId ||
    current.source.kind !== requested.source.kind ||
    current.source.id !== requested.source.id ||
    current.sourceVersion < requested.sourceVersion ||
    (current.sourceVersion === requested.sourceVersion &&
      (current.eventId !== requested.eventId || current.snapshotHash !== requested.snapshotHash))
  )
    throw new Error('O contrato recuperado não corresponde à fonte solicitada.')
  return result
}
