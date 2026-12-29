import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { InstitutionalLearningProvenanceSchema } from '../learning-identity/institutional-provenance'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '../learning-identity/storage-identity'

/** Identidade histórica aceita, nunca autorização de sessão ou seleção por conta pagadora. */
const AccountHubSubjectSnapshotSchema = z
  .strictObject({
    subjectKind: z.enum(['adult_account', 'learner_profile']),
    subjectId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema,
    subjectCreatedAt: z.iso.datetime({ precision: 6 }).nullable(),
  })
  .superRefine((value, ctx) => {
    if (
      (value.subjectKind === 'adult_account' &&
        (value.subjectId !== value.creatorAccountSnapshotId || value.subjectCreatedAt !== null)) ||
      (value.subjectKind === 'learner_profile' && value.subjectCreatedAt === null)
    )
      ctx.addIssue({ code: 'custom', message: 'Origem adulta divergente.' })
  })
  .readonly()
export const HubSubjectSnapshotSchema = z
  .union([
    AccountHubSubjectSnapshotSchema,
    z
      .strictObject({
        subjectKind: z.literal('learner_profile'),
        subjectId: IdentityUuidSchema,
        creatorAccountSnapshotId: z.null(),
        subjectCreatedAt: z.iso.datetime({ precision: 6 }),
        provenance: InstitutionalLearningProvenanceSchema,
      })
      .readonly(),
  ])
  .readonly()
export function hubSubjectSnapshotForIdentity(
  identityInput: LearningStorageIdentity,
  birth: string | null,
) {
  const identity = LearningStorageIdentitySchema.parse(identityInput)
  return HubSubjectSnapshotSchema.parse({
    subjectKind: identity.kind,
    subjectId: identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    creatorAccountSnapshotId:
      identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId,
    subjectCreatedAt: birth,
    ...(identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null
      ? { provenance: identity.provenance }
      : {}),
  })
}
export function hubSubjectStorageIdentity(input: HubSubjectSnapshot): LearningStorageIdentity {
  const subject = HubSubjectSnapshotSchema.parse(input)
  return LearningStorageIdentitySchema.parse(
    subject.subjectKind === 'adult_account'
      ? { kind: 'adult_account', accountId: subject.subjectId }
      : {
          kind: 'learner_profile',
          profileId: subject.subjectId,
          creatorAccountSnapshotId: subject.creatorAccountSnapshotId,
          ...(subject.creatorAccountSnapshotId === null ? { provenance: subject.provenance } : {}),
        },
  )
}
export type HubSubjectSnapshot = z.infer<typeof HubSubjectSnapshotSchema>

const common = {
  subject: HubSubjectSnapshotSchema,
  contentId: IdentityUuidSchema,
  channelId: IdentityUuidSchema,
  transitionId: IdentityUuidSchema,
}
/** Só o motivo destinado ao autor; nunca o relato de quem denunciou. */
export const GeneralModerationEffectSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      ...common,
      kind: z.literal('community_contribution'),
      contribution: z.enum(['thread', 'comment']),
    }),
    z.strictObject({ ...common, kind: z.literal('mural_comment') }),
    z.strictObject({
      ...common,
      kind: z.literal('mural_moderation_message'),
      reason: z.string().min(1).max(1000),
      title: z.string(),
      moderatorName: z.string().nullable(),
    }),
  ])
  .readonly()
export type GeneralModerationEffect = z.infer<typeof GeneralModerationEffectSchema>

export const HubModerationDeliveryRequestSchema = z
  .strictObject({
    purpose: z.literal('hub_moderation_delivery_v1'),
    deliveryId: IdentityUuidSchema,
    payloadHash: Sha256Schema,
  })
  .readonly()
export type HubModerationDeliveryRequest = z.infer<typeof HubModerationDeliveryRequestSchema>

export const HubModerationDeliveryPurposeSchema = z
  .strictObject({
    purpose: z.literal('hub_moderation_delivery_purpose_v1'),
    request: HubModerationDeliveryRequestSchema,
    decisionId: IdentityUuidSchema,
    decisionAction: z.enum(['approve', 'appeal_accept', 'hide', 'reject']),
    moderatorId: IdentityUuidSchema,
    acceptedAt: z.iso.datetime({ precision: 6 }),
    effect: GeneralModerationEffectSchema,
    sourceHash: Sha256Schema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    const start = Date.parse(value.checkedAt),
      end = Date.parse(value.validUntil),
      effect = value.effect
    if (
      end <= start ||
      end > start + 2000 ||
      Date.parse(value.acceptedAt) > start ||
      effect.transitionId !== value.decisionId ||
      effect.subject.subjectKind !== 'learner_profile' ||
      (effect.kind === 'mural_moderation_message'
        ? !['hide', 'reject'].includes(value.decisionAction)
        : !['approve', 'appeal_accept'].includes(value.decisionAction))
    )
      ctx.addIssue({ code: 'custom', message: 'Aceite de moderação inconsistente.' })
  })
  .readonly()
export type HubModerationDeliveryPurpose = z.infer<typeof HubModerationDeliveryPurposeSchema>

/** Fatos estáveis do ledger; a janela de consulta não muda a identidade da entrega. */
export function canonicalHubModerationDeliverySource(input: HubModerationDeliveryPurpose) {
  const value = HubModerationDeliveryPurposeSchema.parse(input)
  return JSON.stringify({
    purpose: value.purpose,
    request: value.request,
    decisionId: value.decisionId,
    decisionAction: value.decisionAction,
    moderatorId: value.moderatorId,
    acceptedAt: value.acceptedAt,
    effect: value.effect,
  })
}

export const HubModerationDeliveryReceiptSchema = z
  .strictObject({
    purpose: z.literal('hub_moderation_delivery_receipt_v1'),
    request: HubModerationDeliveryRequestSchema,
    sourceHash: Sha256Schema,
    decisionId: IdentityUuidSchema,
    subject: HubSubjectSnapshotSchema,
    state: z.enum(['applied', 'ignored_subject_ended']),
    completedAt: InstantSchema,
  })
  .readonly()
export type HubModerationDeliveryReceipt = z.infer<typeof HubModerationDeliveryReceiptSchema>
