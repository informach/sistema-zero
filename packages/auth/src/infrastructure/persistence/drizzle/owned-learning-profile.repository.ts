import {
  familyContinuityMilestones,
  familyDependentStage,
} from '@sistemazero/core/family-continuity'
import {
  OWNED_LEARNING_PROFILE_SOURCE,
  type OwnedLearningProfileRequest,
  OwnedLearningProfileRequestSchema,
  type OwnedLearningProfileScope,
  OwnedLearningProfileScopeSchema,
} from '@sistemazero/core/learning-identity'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, eq, lte } from 'drizzle-orm'
import { OwnRegularSessionUnavailableError } from '../../../domain/account-session/errors'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { OwnedLearningProfileReader } from '../../../domain/ports/owned-learning-profile.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import { readAccountFamilyMembership } from './account-family-membership-state'
import { readAuthSnapshot } from './auth-read-snapshot'
import type { Database } from './db'
import { familyDependencyFact } from './family-dependency-fact'
import { readLearnerStorageProvenance } from './learner-storage-provenance'
import { readCurrentRegularSession } from './regular-session-state'
import { profileAdultOwners, profileCreationIntents, profiles } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'

/** Current regular ownership authorizes this physical subject, without granting a license. */
export class DrizzleOwnedLearningProfileRepository implements OwnedLearningProfileReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(input: OwnedLearningProfileRequest): Promise<OwnedLearningProfileScope> {
    const request = OwnedLearningProfileRequestSchema.parse(input)
    const denied = () =>
      OwnedLearningProfileScopeSchema.parse({
        source: OWNED_LEARNING_PROFILE_SOURCE,
        state: 'denied',
        request,
      })
    try {
      return await readAuthSnapshot(this.db, this.clock, async (tx, window) => {
        const session = await readCurrentRegularSession(tx, request, window.now)
        if (
          !session ||
          session.app === 'escola' ||
          (session.authenticatedAt !== null && session.authenticatedAt > window.now)
        )
          return denied()
        window.narrow(session.expiresAt)
        await window.budget()
        const [row] = await tx
          .select({
            owner: profileAdultOwners,
            profile: profiles,
            intentCreator: profileCreationIntents.userId,
          })
          .from(profileAdultOwners)
          .innerJoin(profiles, eq(profiles.id, profileAdultOwners.profileId))
          .leftJoin(profileCreationIntents, eq(profileCreationIntents.profileId, profiles.id))
          .where(
            and(
              eq(profileAdultOwners.profileId, request.actor.profileId),
              eq(profileAdultOwners.userId, request.actor.userId),
              lte(profileAdultOwners.confirmedAt, window.now),
              eq(profiles.status, 'active'),
              eq(profiles.admissionState, 'ready'),
            ),
          )
          .limit(1)
        if (!row) return denied()
        const stage = familyDependentStage(row.profile.birthDate, saoPauloDayKey(window.now))
        const milestones = familyContinuityMilestones(row.profile.birthDate)
        if (!milestones || stage === 'minor' || stage === 'unknown') return denied()
        if (stage === 'adult_dependent') window.narrow(new Date(milestones.dependentUntil))
        if (row.intentCreator !== null && row.intentCreator !== row.profile.accountUserId)
          throw new StudyAuthorityUnavailableError()
        const provenance = await readLearnerStorageProvenance(
          tx,
          request.actor.profileId,
          row.intentCreator ?? row.profile.accountUserId,
          window.budget,
        )
        const familyMembership = request.includeFamilyMembership
          ? await readAccountFamilyMembership(tx, request.actor.userId, window)
          : undefined
        const checkedAt = window.now.toISOString(),
          validUntil = window.validUntil()
        return OwnedLearningProfileScopeSchema.parse({
          source: OWNED_LEARNING_PROFILE_SOURCE,
          state: 'resolved',
          request,
          session: {
            state: 'resolved',
            request: {
              purpose: 'own_regular_session',
              ...(request.includeFamilyMembership ? { includeFamilyMembership: true } : {}),
              actor: { userId: request.actor.userId, sessionId: request.actor.sessionId },
            },
            accountId: request.actor.userId,
            role: session.role,
            userVersion: session.version,
            ...(familyMembership ? { familyMembership } : {}),
            checkedAt,
            validUntil,
          },
          identity: provenance.identity,
          ownershipVersion: row.owner.version,
          profileAgeVersion: row.profile.ageVersion,
          familyDependency: familyDependencyFact(row.profile.id, row.profile, window.now),
          ...(request.includeCertificateIdentity
            ? {
                certificateIdentity: {
                  fullName: row.profile.name,
                  confirmed: Boolean(row.profile.identityConfirmedAt && row.profile.publicNickname),
                },
              }
            : {}),
          adultSince: milestones.autonomyAt,
          authCreatedAtUTC6: provenance.authCreatedAtUTC6,
          checkedAt,
          validUntil,
        })
      })
    } catch (cause) {
      if (
        cause instanceof FamilyAuthorityUnavailableError ||
        cause instanceof StudyAuthorityUnavailableError ||
        isSqlWindowFailure(cause)
      )
        throw new OwnRegularSessionUnavailableError()
      throw cause
    }
  }
}
