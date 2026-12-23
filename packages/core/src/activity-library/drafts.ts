import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { TrailBadgeSchema } from '../trail-badge'
import {
  ActivityPublicationContentSchema,
  ActivityStepSchema,
  ActivityVariantSchema,
} from './content'
import { ActivityDraftCriterionSchema } from './criteria'
import { ActivityProjectRefSchema, LearnerDocumentRefSchema } from './materials'
import { ActivityDraftRecordSchema } from './record'

const contentFields = ActivityPublicationContentSchema.unwrap().shape
const variantFields = ActivityVariantSchema.unwrap().shape
const stepFields = ActivityStepSchema.unwrap().shape
const draftText = z.string().trim().max(4_000)
const draftNotes = z.array(draftText).max(40).readonly()
const draftStep = z
  .strictObject({
    ...stepFields,
    title: z.string().trim().max(160),
    learnerDocument: LearnerDocumentRefSchema.nullable(),
    workspace: stepFields.workspace.nullable(),
  })
  .readonly()
const draftVariant = z
  .strictObject({
    ...variantFields,
    title: z.string().trim().max(160),
    devices: z
      .array(variantFields.devices.unwrap().element)
      .max(3)
      .refine((values) => new Set(values).size === values.length)
      .readonly(),
    format: variantFields.format.nullable(),
    authorialContribution: draftText,
    requiredChanges: draftNotes,
    baseline: ActivityProjectRefSchema.nullable(),
    solution: ActivityProjectRefSchema.nullable(),
    estimatedMinutes: variantFields.estimatedMinutes.nullable(),
    alternatives: draftNotes,
    steps: z.array(draftStep).max(64).readonly(),
  })
  .readonly()

/** Incomplete authoring is explicit. This type must never be consumed as published learner content. */
export const ActivityDraftContentSchema = z
  .strictObject({
    ...contentFields,
    description: draftText,
    objectives: z
      .array(
        contentFields.objectives
          .unwrap()
          .element.unwrap()
          .extend({
            observableResult: draftText,
            criterionIds: z.array(IdentityUuidSchema).max(40).readonly(),
          })
          .readonly(),
      )
      .max(20)
      .readonly(),
    criteria: z.array(ActivityDraftCriterionSchema).max(40).readonly(),
    skillsPracticed: z
      .array(contentFields.skillsPracticed.unwrap().element)
      .max(20)
      .refine((values) => new Set(values).size === values.length)
      .readonly(),
    startingInstructions: draftText,
    playtestProcedure: draftNotes,
    homeGuide: contentFields.homeGuide.nullable(),
    professionalGuide: contentFields.professionalGuide.nullable(),
    variants: z.array(draftVariant).max(24).readonly(),
    record: ActivityDraftRecordSchema.optional(),
    trailBadge: TrailBadgeSchema,
  })
  .readonly()
export type ActivityDraftContent = z.infer<typeof ActivityDraftContentSchema>

export function emptyActivityDraftContent(title: string): ActivityDraftContent {
  return ActivityDraftContentSchema.parse({
    title,
    description: '',
    objectives: [],
    criteria: [],
    skillsPracticed: [],
    curricularReferences: [],
    startingInstructions: '',
    playtestProcedure: [],
    homeGuide: null,
    professionalGuide: null,
    variants: [],
  })
}
export const CreateActivityDraftCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    title: contentFields.title,
  })
  .readonly()
export const SaveActivityDraftCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    draftId: IdentityUuidSchema,
    expectedVersion: VersionSchema,
    content: ActivityDraftContentSchema,
  })
  .readonly()
export const PreviewActivityDraftCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    draftId: IdentityUuidSchema,
    expectedVersion: VersionSchema,
  })
  .readonly()
export const PublishActivityDraftCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    draftId: IdentityUuidSchema,
    expectedVersion: VersionSchema,
    expectedCurrentRevisionId: IdentityUuidSchema.nullable(),
    previewId: IdentityUuidSchema,
    contentSha256: Sha256Schema,
    /** Aprovação editorial gravada no servidor; um booleano do cliente não prova revisão. */
    reviewId: IdentityUuidSchema,
  })
  .readonly()
export const ActivityDraftViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    activityId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    version: VersionSchema,
    content: ActivityDraftContentSchema,
    state: z.enum(['active', 'archived']),
    updatedAt: InstantSchema,
  })
  .readonly()
export type CreateActivityDraftCommand = z.infer<typeof CreateActivityDraftCommandSchema>
export type SaveActivityDraftCommand = z.infer<typeof SaveActivityDraftCommandSchema>
export type PreviewActivityDraftCommand = z.infer<typeof PreviewActivityDraftCommandSchema>
export type PublishActivityDraftCommand = z.infer<typeof PublishActivityDraftCommandSchema>
export type ActivityDraftView = z.infer<typeof ActivityDraftViewSchema>
