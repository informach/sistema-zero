import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { LearnerProfileActorSchema, VerifiedActorSchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'
import { ResolvedSchoolLearningScopeSchema } from './school-scope'
import { LearnerStorageIdentitySchema } from './storage-identity'

export * from './conversation-delivery-lifecycle'
export * from './history-inspection'
export * from './institutional-provenance'
export * from './learning-event-delivery-lifecycle'
export * from './learning-subject'
export * from './lesson-history'
export * from './profile-lifecycle'
export * from './school-scope'
export * from './storage-identity'

/** The private caller derives these IDs from the authenticated student session. */
export const LearnerStorageScopeRequestSchema = LearnerProfileActorSchema
export type LearnerStorageScopeRequest = z.infer<typeof LearnerStorageScopeRequestSchema>

/** A current study identity is not a lesson license, payment proof or parental permission. */
export const ResolvedLearnerStorageScopeSchema = z
  .strictObject({
    state: z.literal('resolved'),
    actor: LearnerProfileActorSchema,
    /** Auth attests the current study actor; meaningful only within this scope's window. */
    verifiedActor: VerifiedActorSchema.readonly(),
    identity: LearnerStorageIdentitySchema,
    /** Immutable Auth birth, mandatory for an institutional origin. Never inferred from custody. */
    authCreatedAtUTC6: z.iso.datetime({ precision: 6 }).optional(),
    authorizationVersion: VersionSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((scope, ctx) => {
    const start = Date.parse(scope.checkedAt),
      end = Date.parse(scope.validUntil)
    if (
      scope.identity.profileId !== scope.actor.profileId ||
      scope.verifiedActor.kind !== 'learner' ||
      scope.verifiedActor.actorId !== scope.actor.userId ||
      scope.verifiedActor.sessionId !== scope.actor.sessionId ||
      scope.verifiedActor.effectiveProfileId !== scope.actor.profileId ||
      scope.verifiedActor.authorizationVersion !== scope.authorizationVersion ||
      (scope.identity.creatorAccountSnapshotId === null && !scope.authCreatedAtUTC6) ||
      (scope.authCreatedAtUTC6 !== undefined && Date.parse(scope.authCreatedAtUTC6) > start) ||
      end <= start ||
      end > start + 2000
    )
      ctx.addIssue({ code: 'custom', message: 'Identidade de estudo ou janela inconsistente.' })
  })
export const LearnerStorageScopeSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ state: z.literal('denied'), actor: LearnerProfileActorSchema }),
    ResolvedLearnerStorageScopeSchema,
  ])
  .readonly()
export type LearnerStorageScope = z.infer<typeof LearnerStorageScopeSchema>

/** Trusted storage context from the authenticated boundary; never accepted as browser authority. */
export const LearningExecutionWindowSchema = z
  .strictObject({
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((window, ctx) => {
    const start = Date.parse(window.checkedAt),
      end = Date.parse(window.validUntil)
    if (end <= start || end > start + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela de execução inconsistente.' })
  })
  .readonly()

/** Account-authenticated study and adult sessions. A school badge is a different principal. */
export const AccountSessionLearningStorageContextSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('adult_account'),
      accountId: IdentityUuidSchema,
      executionWindow: LearningExecutionWindowSchema.optional(),
    }),
    z.strictObject({
      kind: z.literal('learner_profile'),
      scope: ResolvedLearnerStorageScopeSchema.readonly(),
      executionWindow: LearningExecutionWindowSchema.optional(),
    }),
  ])
  .readonly()
export type AccountSessionLearningStorageContext = z.infer<
  typeof AccountSessionLearningStorageContextSchema
>
export const SchoolLearningStorageContextSchema = z
  .strictObject({
    kind: z.literal('learner_profile'),
    scope: ResolvedSchoolLearningScopeSchema.readonly(),
    executionWindow: LearningExecutionWindowSchema.optional(),
  })
  .readonly()
export type SchoolLearningStorageContext = z.infer<typeof SchoolLearningStorageContextSchema>
export const LearningStorageContextSchema = z
  .union([AccountSessionLearningStorageContextSchema, SchoolLearningStorageContextSchema])
  .readonly()
export type LearningStorageContext = z.infer<typeof LearningStorageContextSchema>
export * from './course-actor'
export * from './course-next-step'
export * from './delivery-actor'
export * from './learning-showcase-source'
export * from './own-read-authority'
export * from './saved-course'
