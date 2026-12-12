import { z } from 'zod'
import { ResolvedOwnRegularSessionSchema } from '../account-session'
import { AuthorityWindowSchema, InstantSchema, VersionSchema } from '../contracts'
import { FamilyDependencyFactSchema } from '../family-continuity/dependency-facts'
import { IdentityUuidSchema } from '../identity'
import { CertificateIdentityFactSchema } from './certificate-identity-fact'
import { LearnerStorageIdentitySchema } from './storage-identity'

export const OWNED_LEARNING_PROFILE_PATH = '/auth/internal/owned-learning-profile'
export const OWNED_LEARNING_PROFILE_SOURCE = 'auth-owned-learning-profile-v1'

/** Explicit subject selection in an own regular session; never a Kids session or a license. */
export const OwnedLearningProfileRequestSchema = z
  .strictObject({
    purpose: z.literal('own_learning_profile'),
    includeFamilyMembership: z.literal(true).optional(),
    includeCertificateIdentity: z.literal(true).optional(),
    actor: z
      .strictObject({
        userId: IdentityUuidSchema,
        profileId: IdentityUuidSchema,
        sessionId: IdentityUuidSchema,
      })
      .readonly(),
  })
  .readonly()
export type OwnedLearningProfileRequest = z.infer<typeof OwnedLearningProfileRequestSchema>

export const ResolvedOwnedLearningProfileSchema = z
  .strictObject({
    source: z.literal(OWNED_LEARNING_PROFILE_SOURCE),
    state: z.literal('resolved'),
    request: OwnedLearningProfileRequestSchema,
    session: ResolvedOwnRegularSessionSchema,
    identity: LearnerStorageIdentitySchema,
    ownershipVersion: VersionSchema,
    profileAgeVersion: VersionSchema,
    familyDependency: FamilyDependencyFactSchema,
    certificateIdentity: CertificateIdentityFactSchema.optional(),
    adultSince: InstantSchema,
    authCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((scope, ctx) => {
    const start = Date.parse(scope.checkedAt)
    if (
      !AuthorityWindowSchema.safeParse({ checkedAt: scope.checkedAt, validUntil: scope.validUntil })
        .success ||
      scope.request.actor.userId !== scope.session.accountId ||
      (scope.request.includeCertificateIdentity === true) !==
        (scope.certificateIdentity !== undefined) ||
      scope.request.includeFamilyMembership !== scope.session.request.includeFamilyMembership ||
      scope.request.actor.sessionId !== scope.session.request.actor.sessionId ||
      scope.identity.profileId !== scope.request.actor.profileId ||
      scope.familyDependency.profileId !== scope.identity.profileId ||
      (scope.familyDependency.state === 'known' &&
        (scope.familyDependency.profileAgeVersion !== scope.profileAgeVersion ||
          (Date.parse(scope.familyDependency.dependentUntil) > start &&
            Date.parse(scope.validUntil) > Date.parse(scope.familyDependency.dependentUntil)))) ||
      scope.session.checkedAt !== scope.checkedAt ||
      scope.session.validUntil !== scope.validUntil ||
      Date.parse(scope.adultSince) > start ||
      Date.parse(scope.authCreatedAtUTC6) > start
    )
      ctx.addIssue({ code: 'custom', message: 'Titularidade, sessão ou janela inconsistente.' })
  })
  .readonly()
export type ResolvedOwnedLearningProfile = z.infer<typeof ResolvedOwnedLearningProfileSchema>

export const OwnedLearningProfileScopeSchema = z
  .discriminatedUnion('state', [
    z
      .strictObject({
        source: z.literal(OWNED_LEARNING_PROFILE_SOURCE),
        state: z.literal('denied'),
        request: OwnedLearningProfileRequestSchema,
      })
      .readonly(),
    ResolvedOwnedLearningProfileSchema,
  ])
  .readonly()
export type OwnedLearningProfileScope = z.infer<typeof OwnedLearningProfileScopeSchema>
