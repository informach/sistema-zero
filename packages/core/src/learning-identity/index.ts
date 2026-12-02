import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { LearnerProfileActorSchema, VerifiedActorSchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'

export * from './conversation-delivery-lifecycle'
export * from './history-inspection'
export * from './lesson-history'

/** Storage subject, independent of the current authorizer, payer and custody. */
export const LearningSubjectSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('learner_profile'), profileId: IdentityUuidSchema }),
  ])
  .readonly()
export type LearningSubject = z.infer<typeof LearningSubjectSchema>

export const LearnerStorageIdentitySchema = z
  .strictObject({
    kind: z.literal('learner_profile'),
    profileId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema,
  })
  .readonly()
export type LearnerStorageIdentity = z.infer<typeof LearnerStorageIdentitySchema>

export const LearningStorageIdentitySchema = z
  .union([
    LearnerStorageIdentitySchema,
    z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }).readonly(),
  ])
  .readonly()
export type LearningStorageIdentity = z.infer<typeof LearningStorageIdentitySchema>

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
export const LearningStorageContextSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }),
    z.strictObject({
      kind: z.literal('learner_profile'),
      scope: ResolvedLearnerStorageScopeSchema.readonly(),
    }),
  ])
  .readonly()
export type LearningStorageContext = z.infer<typeof LearningStorageContextSchema>
