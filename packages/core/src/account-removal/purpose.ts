import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { AdultRemovalOperationReceiptSchema } from './confirmation'
import { AdultRemovalPreflightRequestSchema } from './index'

export const AdultRemovalPurposeRequestSchema = z
  .strictObject({
    purpose: z.literal('adult_removal_purpose_v2'),
    operationId: IdentityUuidSchema,
    target: AdultRemovalPreflightRequestSchema.unwrap().shape.target,
  })
  .readonly()
export type AdultRemovalPurposeRequest = z.infer<typeof AdultRemovalPurposeRequestSchema>
/** Auth-validated immutable confirmed purpose. No original SID/proof, child list or browser approval. */
export const AdultRemovalConfirmedPurposeSchema = AdultRemovalOperationReceiptSchema.extend({
  captureHash: Sha256Schema,
  scopeHash: Sha256Schema,
  fencedAccountVersion: z.number().int().min(1).max(2_147_483_647),
})
export const AdultRemovalPurposeSchema = z
  .strictObject({
    source: z.literal('auth-adult-removal-purpose-v2'),
    request: AdultRemovalPurposeRequestSchema,
    confirmation: AdultRemovalConfirmedPurposeSchema.nullable(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((frame, ctx) => {
    const checked = Date.parse(frame.checkedAt),
      until = Date.parse(frame.validUntil),
      confirmation = frame.confirmation
    if (
      until <= checked ||
      until > checked + 2000 ||
      (confirmation &&
        (confirmation.operationId !== frame.request.operationId ||
          confirmation.target.accountId !== frame.request.target.accountId ||
          Date.parse(confirmation.confirmedAt) > checked))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Propósito, alvo ou janela incompatíveis com o pedido.',
      })
  })
  .readonly()
export type AdultRemovalPurpose = z.infer<typeof AdultRemovalPurposeSchema>
export function canonicalAdultRemovalPurpose(input: { request: unknown; confirmation: unknown }) {
  return JSON.stringify({
    purpose: 'adult_removal_purpose_snapshot_v2',
    request: AdultRemovalPurposeRequestSchema.parse(input.request),
    confirmation: AdultRemovalConfirmedPurposeSchema.nullable().parse(input.confirmation),
  })
}
