import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { AdultRemovalConfirmedPurposeSchema, AdultRemovalPurposeRequestSchema } from './purpose'

export const DetachAdultAuthRequestSchema = z
  .strictObject({
    purpose: z.literal('adult_removal_auth_detachment_v2'),
    operationId: IdentityUuidSchema,
    target: AdultRemovalPurposeRequestSchema.unwrap().shape.target,
    expectedPurposeHash: Sha256Schema,
  })
  .readonly()
export type DetachAdultAuthRequest = z.infer<typeof DetachAdultAuthRequestSchema>
export const AdultAuthDetachmentCountsSchema = z.strictObject({
  financialFamiliesReleased: z.number().int().nonnegative(),
  membershipsEnded: z.number().int().nonnegative(),
  guardianshipsEnded: z.number().int().nonnegative(),
  pendingInvitationsWithdrawn: z.number().int().nonnegative(),
  adultInstitutionLinksEnded: z.number().int().nonnegative(),
  refreshFamiliesRevoked: z.number().int().nonnegative(),
  desktopDevicesRevoked: z.number().int().nonnegative(),
  studyGrantsRevoked: z.number().int().nonnegative(),
  studyCodesRevoked: z.number().int().nonnegative(),
  passwordResetTokensDeleted: z.number().int().nonnegative(),
  otpCodesDeleted: z.number().int().nonnegative(),
  impersonationTokensDeleted: z.number().int().nonnegative(),
  desktopPairingsDeleted: z.number().int().nonnegative(),
})
export type AdultAuthDetachmentCounts = z.infer<typeof AdultAuthDetachmentCountsSchema>
export const AdultAuthDetachmentRecordSchema = z
  .strictObject({
    command: DetachAdultAuthRequestSchema,
    requestHash: Sha256Schema,
    confirmation: AdultRemovalConfirmedPurposeSchema,
    startedAt: InstantSchema,
    detachedAt: InstantSchema,
    counts: AdultAuthDetachmentCountsSchema,
  })
  .superRefine((record, ctx) => {
    const { command, confirmation } = record,
      start = Date.parse(record.startedAt),
      end = Date.parse(record.detachedAt)
    if (
      command.operationId !== confirmation.operationId ||
      command.target.accountId !== confirmation.target.accountId ||
      command.expectedPurposeHash !== confirmation.purposeHash ||
      start < Date.parse(confirmation.confirmedAt) ||
      end < start ||
      end >= start + 2000
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Encerramento Auth incompatível com o propósito ou a janela.',
      })
  })
export type AdultAuthDetachmentRecord = z.infer<typeof AdultAuthDetachmentRecordSchema>
export const AdultAuthDetachmentReceiptSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  caseId: IdentityUuidSchema,
  target: AdultRemovalPurposeRequestSchema.unwrap().shape.target,
  state: z.literal('auth_detached'),
  purposeHash: Sha256Schema,
  receiptHash: Sha256Schema,
  detachedAt: InstantSchema,
  counts: AdultAuthDetachmentCountsSchema,
})
export type AdultAuthDetachmentReceipt = z.infer<typeof AdultAuthDetachmentReceiptSchema>
export function canonicalDetachAdultAuth(input: unknown) {
  return JSON.stringify({
    purpose: 'adult_auth_detachment_request_v2',
    command: DetachAdultAuthRequestSchema.parse(input),
  })
}
export function canonicalAdultAuthDetachment(input: unknown) {
  return JSON.stringify({
    purpose: 'adult_auth_detachment_receipt_v2',
    record: AdultAuthDetachmentRecordSchema.parse(input),
  })
}
