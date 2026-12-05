import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { LearningEventDeliveryLifecycleRecordSchema } from '../learning-identity/learning-event-delivery-lifecycle'
import {
  LearnerStorageIdentitySchema,
  LearningStorageIdentitySchema,
  sameLearningStorageIdentity,
} from '../learning-identity/storage-identity'

/** Identidade histórica esperada; não autentica o alvo nem concede licença. */
export const SubjectFinancialFactsTargetSchema = z
  .strictObject({
    identity: LearningStorageIdentitySchema,
    generationCreatedAt: z.iso.datetime({ precision: 6 }),
  })
  .readonly()
export type SubjectFinancialFactsTarget = z.infer<typeof SubjectFinancialFactsTargetSchema>
export function subjectFinancialFactsKey(target: SubjectFinancialFactsTarget): string {
  const identity = target.identity
  return `${identity.kind}:${identity.kind === 'adult_account' ? identity.accountId : identity.profileId}`
}
export const SubjectFinancialOriginSchema = z.union([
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
export const SubjectFinancialFactsResultSchema = z.discriminatedUnion('state', [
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
      financialOrigin: SubjectFinancialOriginSchema,
    })
    .readonly(),
])

export type SubjectFinancialFactsResult = z.infer<typeof SubjectFinancialFactsResultSchema>
/** Correlação factual, sem transformar lifecycle terminal em autorização. */
export function subjectFinancialFactsMatch(
  target: SubjectFinancialFactsTarget,
  result: SubjectFinancialFactsResult,
): boolean {
  if (result.state !== 'observed') return true
  const { lifecycle: record, financialOrigin: origin } = result
  const matches =
    record.kind === 'adult_account'
      ? target.identity.kind === 'adult_account' &&
        record.accountId === target.identity.accountId &&
        record.account?.createdAt === target.generationCreatedAt
      : target.identity.kind === 'learner_profile' &&
        record.profileId === target.identity.profileId &&
        !!record.profile &&
        sameLearningStorageIdentity(
          LearnerStorageIdentitySchema.parse({
            kind: 'learner_profile',
            profileId: record.profileId,
            creatorAccountSnapshotId: record.profile.creatorAccountSnapshotId,
            ...(record.profile.provenance ? { provenance: record.profile.provenance } : {}),
          }),
          target.identity,
        ) &&
        record.profile.createdAt === target.generationCreatedAt
  return (
    matches &&
    !(
      record.kind === 'learner_profile' &&
      record.profile?.creatorAccountSnapshotId === null &&
      origin.state === 'known'
    ) &&
    !(
      origin.state === 'known' &&
      (origin.kind === 'adult_self'
        ? record.kind !== 'adult_account' || origin.accountId !== record.accountId
        : record.kind !== 'learner_profile' ||
          !record.profile ||
          (origin.kind === 'legacy_private' &&
            (record.profile.registrationKind !== 'legacy_private' ||
              origin.accountId !== record.profile.creatorAccountSnapshotId)))
    )
  )
}
