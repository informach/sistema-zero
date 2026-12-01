import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import {
  AdultRemovalCaseAcceptanceSchema,
  AdultRemovalCaseCaptureRecordSchema,
  AdultRemovalCaseCountsSchema,
} from './case'
import { AdultRemovalPreflightRequestSchema } from './index'

const requestShape = AdultRemovalPreflightRequestSchema.unwrap().shape
export const ConfirmAdultRemovalSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  caseId: IdentityUuidSchema,
  target: requestShape.target,
  expectedCaptureHash: Sha256Schema,
  expectedScopeHash: Sha256Schema,
  reason: z.string().trim().min(20).max(2000),
})
export const ConfirmAdultRemovalRequestSchema = z
  .strictObject({ actor: requestShape.actor, command: ConfirmAdultRemovalSchema })
  .readonly()
export type ConfirmAdultRemovalRequest = z.infer<typeof ConfirmAdultRemovalRequestSchema>
export const ReadAdultRemovalOperationRequestSchema = z
  .strictObject({ actor: requestShape.actor, operationId: IdentityUuidSchema })
  .readonly()
export type ReadAdultRemovalOperationRequest = z.infer<
  typeof ReadAdultRemovalOperationRequestSchema
>

/** Recorded by Auth after actual current own superadmin confirmation, never accepted from a browser. */
export const AdultRemovalConfirmationRecordSchema = z
  .strictObject({
    command: ConfirmAdultRemovalSchema,
    capture: z.strictObject({ hash: Sha256Schema, record: AdultRemovalCaseCaptureRecordSchema }),
    acceptance: AdultRemovalCaseAcceptanceSchema,
    requestHash: Sha256Schema,
    confirmedAt: InstantSchema,
    fencedAccountVersion: z.number().int().min(1).max(2_147_483_647),
  })
  .superRefine((record, ctx) => {
    const { command, capture, acceptance } = record,
      at = Date.parse(record.confirmedAt)
    if (
      command.caseId !== capture.record.command.id ||
      command.target.accountId !== capture.record.command.target.accountId ||
      command.expectedCaptureHash !== capture.hash ||
      command.expectedScopeHash !== capture.record.scopeHash ||
      acceptance.purpose !== 'adult_removal_confirm_v2' ||
      acceptance.actorId !== capture.record.acceptance.actorId ||
      at < Date.parse(acceptance.checkedAt) ||
      at >= Date.parse(acceptance.validUntil) ||
      at < Date.parse(capture.record.capturedAt) ||
      at >= Date.parse(capture.record.expiresAt) ||
      record.fencedAccountVersion !== capture.record.command.expectedAccountVersion + 1
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Confirmação incompatível com a análise e a autoridade atuais.',
      })
  })
export type AdultRemovalConfirmationRecord = z.infer<typeof AdultRemovalConfirmationRecordSchema>

export const AdultRemovalOperationReceiptSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  caseId: IdentityUuidSchema,
  target: requestShape.target,
  state: z.literal('confirmed'),
  purposeHash: Sha256Schema,
  confirmedAt: InstantSchema,
  counts: AdultRemovalCaseCountsSchema,
})
export type AdultRemovalOperationReceipt = z.infer<typeof AdultRemovalOperationReceiptSchema>
export function canonicalConfirmAdultRemoval(input: { actorId: string; command: unknown }) {
  return JSON.stringify({
    purpose: 'adult_removal_confirm_request_v2',
    actorId: IdentityUuidSchema.parse(input.actorId),
    command: ConfirmAdultRemovalSchema.parse(input.command),
  })
}
export function canonicalAdultRemovalConfirmation(input: unknown) {
  return JSON.stringify({
    purpose: 'adult_removal_confirmed_purpose_v2',
    record: AdultRemovalConfirmationRecordSchema.parse(input),
  })
}
