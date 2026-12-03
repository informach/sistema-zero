import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearningEventDeliveryLifecycleRecordSchema } from '../learning-identity/learning-event-delivery-lifecycle'
import { PensaSubjectSnapshotSchema } from '../pensa-execution/identity'

const WindowSchema = z
  .strictObject({ checkedAt: InstantSchema, validUntil: InstantSchema })
  .refine(
    ({ checkedAt, validUntil }) =>
      Date.parse(validUntil) > Date.parse(checkedAt) &&
      Date.parse(validUntil) <= Date.parse(checkedAt) + 2000,
  )
  .readonly()
export const PensaParticipantFactsRequestSchema = z
  .strictObject({
    purpose: z.literal('pensa_participant_facts_v1'),
    operationId: IdentityUuidSchema,
    target: PensaSubjectSnapshotSchema,
    window: WindowSchema,
  })
  .readonly()
export type PensaParticipantFactsRequest = z.infer<typeof PensaParticipantFactsRequestSchema>

export const PensaParticipantFinancialOriginSchema = z.union([
  z
    .strictObject({
      state: z.literal('known'),
      kind: z.literal('family_legacy'),
      accountId: IdentityUuidSchema.nullable(),
      familyId: IdentityUuidSchema,
      familyState: z.enum(['active', 'recovery_pending', 'closed']),
    })
    .readonly(),
  z
    .strictObject({
      state: z.literal('known'),
      kind: z.literal('legacy_private'),
      accountId: IdentityUuidSchema,
    })
    .readonly(),
  z
    .strictObject({
      state: z.literal('known'),
      kind: z.literal('adult_self'),
      accountId: IdentityUuidSchema,
    })
    .readonly(),
  z
    .strictObject({
      state: z.literal('unqualified'),
      reason: z.enum(['registration_unproven', 'financial_source_unproven']),
    })
    .readonly(),
])
export const PensaParticipantFactsResultSchema = z.discriminatedUnion('state', [
  z
    .strictObject({
      state: z.literal('not_current'),
      reason: z.enum(['absent', 'origin_changed', 'generation_changed']),
    })
    .readonly(),
  z
    .strictObject({
      state: z.literal('observed'),
      lifecycle: LearningEventDeliveryLifecycleRecordSchema,
      financialOrigin: PensaParticipantFinancialOriginSchema,
    })
    .readonly(),
])
export const PensaParticipantFactsSchema = z
  .strictObject({
    source: z.literal('auth-pensa-participant-facts-v1'),
    request: PensaParticipantFactsRequestSchema,
    result: PensaParticipantFactsResultSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((frame, ctx) => {
    const start = Date.parse(frame.checkedAt),
      end = Date.parse(frame.validUntil)
    if (
      frame.checkedAt !== frame.request.window.checkedAt ||
      end <= start ||
      end > start + 2000 ||
      end > Date.parse(frame.request.window.validUntil)
    )
      ctx.addIssue({ code: 'custom', message: 'Janela factual divergente da operação original.' })
    if (frame.result.state !== 'observed') return
    const { lifecycle: record, financialOrigin: origin } = frame.result,
      target = frame.request.target
    const matches =
      record.kind === 'adult_account'
        ? target.identity.kind === 'adult_account' &&
          record.accountId === target.identity.accountId &&
          record.account?.createdAt === target.generationCreatedAt
        : target.identity.kind === 'learner_profile' &&
          record.profileId === target.identity.profileId &&
          record.profile?.creatorAccountSnapshotId === target.identity.creatorAccountSnapshotId &&
          record.profile.createdAt === target.generationCreatedAt
    if (
      !matches ||
      (origin.state === 'known' &&
        (origin.kind === 'adult_self'
          ? record.kind !== 'adult_account' || origin.accountId !== record.accountId
          : record.kind !== 'learner_profile' ||
            !record.profile ||
            (origin.kind === 'legacy_private' &&
              (record.profile.registrationKind !== 'legacy_private' ||
                origin.accountId !== record.profile.creatorAccountSnapshotId))))
    )
      ctx.addIssue({ code: 'custom', message: 'Fatos não correspondem ao sujeito esperado.' })
  })
  .readonly()
export type PensaParticipantFacts = z.infer<typeof PensaParticipantFactsSchema>
/** Hash factual, não assinatura ou prova de aceite de participação. Inclui a janela pedida. */
export function canonicalPensaParticipantFacts(input: { request: unknown; result: unknown }) {
  return JSON.stringify({
    purpose: 'pensa_participant_facts_snapshot_v1',
    request: PensaParticipantFactsRequestSchema.parse(input.request),
    result: PensaParticipantFactsResultSchema.parse(input.result),
  })
}
