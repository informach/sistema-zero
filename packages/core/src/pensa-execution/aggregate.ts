import { z } from 'zod'
import { PENSA_LIMITS } from '../pensa/limits'
import {
  PensaAdaptationSchema,
  PensaAssetSlotSchema,
  PensaGameDefinitionSchema,
  PensaMessageSchema,
  PensaMissionProgressSchema,
  PensaMissionVerificationSchema,
  PensaPlanDraftSchema,
  PensaProjectRevisionSchema,
} from '../pensa/schemas'
import { PensaSubjectSnapshotSchema } from './identity'

/** Semantic mission/requirement IDs and functional rules stay in the existing engine. */
export const PensaQualifiedCreationRefSchema = z
  .strictObject({
    tool: z.enum(['studio', 'pinta', 'molda']),
    owner: PensaSubjectSnapshotSchema,
    creationId: z.string().min(1).max(120),
    saveRevision: z.string().min(1).max(120),
    contentFingerprint: z.string().min(1).max(200).nullable(),
  })
  .readonly()
export type PensaQualifiedCreationRef = z.infer<typeof PensaQualifiedCreationRefSchema>
export const PensaQualifiedDefinitionSchema = PensaGameDefinitionSchema.omit({
  assetSlots: true,
  adaptations: true,
})
  .extend({
    assetSlots: PensaAssetSlotSchema.omit({ existing: true })
      .extend({ existing: PensaQualifiedCreationRefSchema.nullable() })
      .array()
      .max(PENSA_LIMITS.assetSlots),
    adaptations: PensaAdaptationSchema.omit({ acceptedByProfileId: true })
      .extend({ acceptedBy: PensaSubjectSnapshotSchema.nullable() })
      .array()
      .max(40),
  })
  .readonly()
export const PensaQualifiedRevisionSchema = PensaProjectRevisionSchema.omit({
  definition: true,
  acceptedByProfileId: true,
})
  .extend({
    definition: PensaQualifiedDefinitionSchema,
    acceptedBy: PensaSubjectSnapshotSchema,
  })
  .readonly()
export type PensaQualifiedRevision = z.infer<typeof PensaQualifiedRevisionSchema>
export const PensaQualifiedDraftSchema = PensaPlanDraftSchema.omit({ definition: true })
  .extend({ definition: PensaQualifiedDefinitionSchema.nullable() })
  .readonly()
export type PensaQualifiedDraft = z.infer<typeof PensaQualifiedDraftSchema>
export const PensaQualifiedProgressSchema = PensaMissionProgressSchema.omit({
  assigneeProfileId: true,
  completedByProfileId: true,
  deliveries: true,
  verification: true,
})
  .extend({
    assignee: PensaSubjectSnapshotSchema.nullable(),
    completedBy: PensaSubjectSnapshotSchema.nullable(),
    deliveries: z
      .array(
        z
          .strictObject({
            assetSlotId: z.uuid().nullable(),
            creation: PensaQualifiedCreationRefSchema,
          })
          .readonly(),
      )
      .max(PENSA_LIMITS.assetSlots)
      .readonly(),
    verification: PensaMissionVerificationSchema.omit({ verifiedByProfileId: true })
      .extend({ verifiedBy: PensaSubjectSnapshotSchema })
      .readonly()
      .nullable(),
  })
  .readonly()
export type PensaQualifiedProgress = z.infer<typeof PensaQualifiedProgressSchema>
/** For assistant text this is the addressed learner, not a claim that the learner authored it. */
export const PensaQualifiedMessageSchema = PensaMessageSchema.omit({ profileId: true })
  .extend({ participant: PensaSubjectSnapshotSchema })
  .readonly()
export type PensaQualifiedMessage = z.infer<typeof PensaQualifiedMessageSchema>
export const PensaQualifiedCheckpointSnapshotSchema = z
  .strictObject({
    revision: PensaQualifiedRevisionSchema,
    progress: z.array(PensaQualifiedProgressSchema).max(PENSA_LIMITS.missions).readonly(),
    teamRevision: z.number().int().nonnegative(),
    creation: PensaQualifiedCreationRefSchema,
    creationMetadata: z
      .strictObject({
        name: z.string(),
        kind: z.string(),
        bytes: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
        formatVersion: z.number().int().nonnegative(),
        contentFingerprint: z.string().nullable(),
        parts: z
          .array(
            z
              .strictObject({
                hash: z.string(),
                bytes: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
                rev: z.number().int().nonnegative(),
              })
              .readonly(),
          )
          .readonly(),
      })
      .readonly(),
  })
  .readonly()
export type PensaQualifiedCheckpointSnapshot = z.infer<
  typeof PensaQualifiedCheckpointSnapshotSchema
>
