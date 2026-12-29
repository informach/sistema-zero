import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { AdultRemovalPreflightFactsSchema, AdultRemovalPreflightRequestSchema } from './index'

export const ADULT_REMOVAL_DRAFT_RETENTION_MS = 30 * 86_400_000

const preflight = AdultRemovalPreflightFactsSchema.shape,
  ActorSchema = AdultRemovalPreflightRequestSchema.unwrap().shape.actor,
  TargetSchema = AdultRemovalPreflightRequestSchema.unwrap().shape.target
/** Whole Auth scope captured in one snapshot. No page concatenation, operator or execution approval. */
export const AdultRemovalScopeFactsSchema = AdultRemovalPreflightFactsSchema.omit({
  operator: true,
}).extend({
  account: preflight.account.unwrap(),
  profiles: z.array(preflight.profiles.shape.items.element),
  guardianships: z.array(preflight.guardianships.shape.items.element),
  financialFamilies: z.array(preflight.financialFamilies.shape.items.element),
  memberships: z.array(preflight.memberships.shape.items.element),
  adultInstitutionLinks: z.array(preflight.adultInstitutionLinks.shape.items.element),
})
export const AdultRemovalScopeSchema = z
  .strictObject({ target: TargetSchema, facts: AdultRemovalScopeFactsSchema })
  .superRefine((scope, ctx) => {
    const target = scope.target.accountId,
      facts = scope.facts
    if (
      facts.account.accountId !== target ||
      facts.profiles.some(
        (p) =>
          p.relations.historicalCreator !== (p.creatorAccountSnapshotId === target) ||
          (!p.relations.historicalCreator && !p.relations.guardianshipHistory),
      ) ||
      facts.financialFamilies.some((f) => f.principalUserId !== target) ||
      facts.adultInstitutionLinks.some((l) => l.subject.accountId !== target)
    )
      ctx.addIssue({ code: 'custom', message: 'Snapshot fora do sujeito adulto observado.' })
    const ordered = (ids: string[]) =>
      ids.every((id, index) => index === 0 || id > (ids[index - 1] ?? ''))
    if (
      !ordered(facts.profiles.map((p) => p.profileId)) ||
      !ordered(facts.guardianships.map((p) => p.profileId)) ||
      !ordered(facts.financialFamilies.map((f) => f.familyId)) ||
      !ordered(facts.memberships.map((m) => m.familyId)) ||
      !ordered(facts.adultInstitutionLinks.map((l) => l.id))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Snapshot com referências repetidas ou fora de ordem.',
      })
  })
export type AdultRemovalScope = z.infer<typeof AdultRemovalScopeSchema>
export const CaptureAdultRemovalCaseSchema = z.strictObject({
  id: IdentityUuidSchema,
  target: TargetSchema,
  expectedAccountVersion: z.number().int().min(0).max(2_147_483_647),
  expectedAccountCreatedAt: z.iso.datetime({ precision: 6 }),
  reason: z.string().trim().min(20).max(2000),
})
export type CaptureAdultRemovalCase = z.infer<typeof CaptureAdultRemovalCaseSchema>
export const CaptureAdultRemovalCaseRequestSchema = z
  .strictObject({ actor: ActorSchema, command: CaptureAdultRemovalCaseSchema })
  .readonly()
export type CaptureAdultRemovalCaseRequest = z.infer<typeof CaptureAdultRemovalCaseRequestSchema>
export const CancelAdultRemovalCaseSchema = z.strictObject({
  caseId: IdentityUuidSchema,
  expectedScopeHash: Sha256Schema,
  reason: z.string().trim().min(20).max(2000),
})
export type CancelAdultRemovalCase = z.infer<typeof CancelAdultRemovalCaseSchema>
export const CancelAdultRemovalCaseRequestSchema = z
  .strictObject({ actor: ActorSchema, command: CancelAdultRemovalCaseSchema })
  .readonly()
export type CancelAdultRemovalCaseRequest = z.infer<typeof CancelAdultRemovalCaseRequestSchema>
export const ReadAdultRemovalCaseRequestSchema = z
  .strictObject({ actor: ActorSchema, caseId: IdentityUuidSchema })
  .readonly()
export type ReadAdultRemovalCaseRequest = z.infer<typeof ReadAdultRemovalCaseRequestSchema>
/** Server-recorded actual own administrative acceptance. Capture/cancel never authorizes deletion. */
export const AdultRemovalCaseAcceptanceSchema = z
  .strictObject({
    purpose: z.enum([
      'adult_removal_case_capture_v1',
      'adult_removal_case_cancel_v1',
      'adult_removal_confirm_v2',
    ]),
    actorId: IdentityUuidSchema,
    sessionSnapshotId: IdentityUuidSchema,
    role: z.literal('superadmin'),
    userVersion: z.number().int().min(0).max(2_147_483_647),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((proof, ctx) => {
    const start = Date.parse(proof.checkedAt),
      end = Date.parse(proof.validUntil)
    if (end <= start || end > start + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela administrativa inconsistente.' })
  })
export type AdultRemovalCaseAcceptance = z.infer<typeof AdultRemovalCaseAcceptanceSchema>
export const AdultRemovalCaseCountsSchema = z.strictObject({
  profiles: z.number().int().nonnegative(),
  guardianships: z.number().int().nonnegative(),
  financialFamilies: z.number().int().nonnegative(),
  memberships: z.number().int().nonnegative(),
  adultInstitutionLinks: z.number().int().nonnegative(),
})
export const AdultRemovalCaseReceiptSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    target: TargetSchema,
    state: z.enum(['draft', 'cancelled', 'confirmed']),
    scopeHash: Sha256Schema,
    captureHash: Sha256Schema,
    capturedAt: InstantSchema,
    expiresAt: InstantSchema,
    snapshotState: z.enum(['retained', 'expired', 'purged']),
    cancelledAt: InstantSchema.nullable(),
    counts: AdultRemovalCaseCountsSchema,
  })
  .superRefine((value, ctx) => {
    if ((value.state === 'cancelled') !== (value.cancelledAt !== null))
      ctx.addIssue({ code: 'custom', message: 'Estado e cancelamento incompatíveis.' })
  })
export type AdultRemovalCaseReceipt = z.infer<typeof AdultRemovalCaseReceiptSchema>
export const AdultRemovalCaseCaptureRecordSchema = z
  .strictObject({
    command: CaptureAdultRemovalCaseSchema,
    targetRoleSnapshot: z.enum(['customer', 'staff']),
    acceptance: AdultRemovalCaseAcceptanceSchema,
    capturedAt: InstantSchema,
    expiresAt: InstantSchema,
    retentionPolicy: z.literal('adult-removal-draft-30d-v1'),
    counts: AdultRemovalCaseCountsSchema,
    requestHash: Sha256Schema,
    scopeHash: Sha256Schema,
  })
  .superRefine((record, ctx) => {
    const { command, acceptance } = record,
      at = Date.parse(record.capturedAt)
    if (
      acceptance.purpose !== 'adult_removal_case_capture_v1' ||
      at < Date.parse(acceptance.checkedAt) ||
      at >= Date.parse(acceptance.validUntil) ||
      command.target.accountId === acceptance.actorId ||
      Date.parse(record.expiresAt) !== at + ADULT_REMOVAL_DRAFT_RETENTION_MS
    )
      ctx.addIssue({ code: 'custom', message: 'Captura administrativa incompatível com o escopo.' })
  })
export type AdultRemovalCaseCaptureRecord = z.infer<typeof AdultRemovalCaseCaptureRecordSchema>
export const AdultRemovalCaseCancellationRecordSchema = z
  .strictObject({
    captureHash: Sha256Schema,
    command: CancelAdultRemovalCaseSchema,
    acceptance: AdultRemovalCaseAcceptanceSchema,
    cancelledAt: InstantSchema,
  })
  .superRefine((record, ctx) => {
    const at = Date.parse(record.cancelledAt)
    if (
      record.acceptance.purpose !== 'adult_removal_case_cancel_v1' ||
      at < Date.parse(record.acceptance.checkedAt) ||
      at >= Date.parse(record.acceptance.validUntil)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Cancelamento sem aceitação administrativa vigente.',
      })
  })
export type AdultRemovalCaseCancellationRecord = z.infer<
  typeof AdultRemovalCaseCancellationRecordSchema
>
export function canonicalAdultRemovalCaseCaptureRecord(input: unknown) {
  return JSON.stringify({
    purpose: 'adult_removal_case_capture_receipt_v1',
    record: AdultRemovalCaseCaptureRecordSchema.parse(input),
  })
}
export function canonicalAdultRemovalCaseCancellationRecord(input: unknown) {
  return JSON.stringify({
    purpose: 'adult_removal_case_cancel_receipt_v1',
    record: AdultRemovalCaseCancellationRecordSchema.parse(input),
  })
}
export function canonicalAdultRemovalScope(input: unknown) {
  return JSON.stringify({
    purpose: 'adult_removal_scope_v1',
    scope: AdultRemovalScopeSchema.parse(input),
  })
}
export function canonicalCaptureAdultRemovalCase(input: { actorId: string; command: unknown }) {
  return JSON.stringify({
    purpose: 'capture_adult_removal_case_v1',
    actorId: IdentityUuidSchema.parse(input.actorId),
    command: CaptureAdultRemovalCaseSchema.parse(input.command),
  })
}
