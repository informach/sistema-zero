import { z } from 'zod'
import { ContentRefSchema, InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * Como a oficina acontece (proposta Família, Etapa 4): `online_live` (transmissão ao vivo) ou
 * `onsite` (presencial, sem transmissão, câmera, microfone nem gravação). A modalidade é da
 * oficina/turma, nunca do curso.
 */
export const WORKSHOP_DELIVERY_MODES = ['online_live', 'onsite'] as const
export const WorkshopDeliveryModeSchema = z.enum(WORKSHOP_DELIVERY_MODES)
export type WorkshopDeliveryMode = z.infer<typeof WorkshopDeliveryModeSchema>

export const WorkshopOwnerSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('platform') }),
  z.strictObject({
    kind: z.literal('institution'),
    institutionId: IdentityUuidSchema,
    packageContractId: IdentityUuidSchema,
    packageComponentId: IdentityUuidSchema,
    operationalUnitId: IdentityUuidSchema,
  }),
])
export type WorkshopOwner = Readonly<z.infer<typeof WorkshopOwnerSchema>>

export const ActivityOriginSchema = z.discriminatedUnion('kind', [
  // Origem atribuída pelo servidor após atestar a sessão de estudo da própria equipe.
  z.strictObject({ kind: z.literal('team_study'), profileId: IdentityUuidSchema }),
  z.strictObject({
    kind: z.literal('family_library'),
    familyId: IdentityUuidSchema,
    libraryLicenseId: IdentityUuidSchema,
  }),
  z.strictObject({
    kind: z.literal('workshop'),
    owner: WorkshopOwnerSchema,
    workshopEnrollmentId: IdentityUuidSchema,
    contentItemId: IdentityUuidSchema,
  }),
  z.strictObject({
    kind: z.literal('institution_assignment'),
    institutionId: IdentityUuidSchema,
    enrollmentId: IdentityUuidSchema,
    assignmentId: IdentityUuidSchema,
    recipientId: IdentityUuidSchema,
  }),
])
export type ActivityOrigin = Readonly<z.infer<typeof ActivityOriginSchema>>

export const JourneyOriginSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('self_directed'), profileId: IdentityUuidSchema }),
  z.strictObject({
    kind: z.literal('course_assignment'),
    institutionId: IdentityUuidSchema,
    assignmentId: IdentityUuidSchema,
    recipientId: IdentityUuidSchema,
    coursePublicationRevisionId: IdentityUuidSchema,
  }),
])
export type JourneyOrigin = Readonly<z.infer<typeof JourneyOriginSchema>>

export const JourneyExecutionSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    courseId: IdentityUuidSchema,
    coursePublicationRevisionId: IdentityUuidSchema,
    origin: JourneyOriginSchema,
    version: VersionSchema,
    createdAt: InstantSchema,
  })
  .superRefine((execution, ctx) => {
    if (
      execution.origin.kind === 'self_directed' &&
      execution.origin.profileId !== execution.profileId
    )
      ctx.addIssue({ code: 'custom', path: ['origin'], message: 'Origem de outro perfil.' })
    if (
      execution.origin.kind === 'course_assignment' &&
      execution.origin.coursePublicationRevisionId !== execution.coursePublicationRevisionId
    )
      ctx.addIssue({
        code: 'custom',
        path: ['origin'],
        message: 'Revisão diferente da atribuição.',
      })
  })
export type JourneyExecution = Readonly<z.infer<typeof JourneyExecutionSchema>>

export const ResolveJourneyExecutionCommandSchema = z.strictObject({
  courseId: IdentityUuidSchema,
  selection: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('self_directed') }),
    z.strictObject({ kind: z.literal('assignment'), recipientId: IdentityUuidSchema }),
  ]),
  importProposalId: IdentityUuidSchema.optional(),
})
export type ResolveJourneyExecutionCommand = Readonly<
  z.infer<typeof ResolveJourneyExecutionCommandSchema>
>

export const LearningContextSchema = z.discriminatedUnion('kind', [
  z
    .strictObject({
      kind: z.literal('journey'),
      executionId: IdentityUuidSchema,
      origin: JourneyOriginSchema,
      coursePublicationRevisionId: IdentityUuidSchema,
      lessonId: IdentityUuidSchema,
      blockId: ContentRefSchema,
    })
    .superRefine((context, ctx) => {
      if (
        context.origin.kind === 'course_assignment' &&
        context.origin.coursePublicationRevisionId !== context.coursePublicationRevisionId
      )
        ctx.addIssue({
          code: 'custom',
          path: ['origin'],
          message: 'Revisão diferente da atribuição.',
        })
    }),
  z.strictObject({
    kind: z.literal('workshop'),
    owner: WorkshopOwnerSchema,
    offeringId: IdentityUuidSchema,
    occurrenceId: IdentityUuidSchema,
    workshopEnrollmentId: IdentityUuidSchema,
    contentItemId: IdentityUuidSchema,
    deliveryMode: WorkshopDeliveryModeSchema,
  }),
  z.strictObject({
    kind: z.literal('assignment_variation'),
    institutionId: IdentityUuidSchema,
    assignmentId: IdentityUuidSchema,
    recipientId: IdentityUuidSchema,
    variationRevisionId: IdentityUuidSchema,
    responseId: IdentityUuidSchema,
  }),
  z.strictObject({
    kind: z.literal('activity'),
    activityId: IdentityUuidSchema,
    revisionId: IdentityUuidSchema,
    variantId: IdentityUuidSchema,
    attemptId: IdentityUuidSchema,
    origin: ActivityOriginSchema,
  }),
])
export type LearningContext = Readonly<z.infer<typeof LearningContextSchema>>
