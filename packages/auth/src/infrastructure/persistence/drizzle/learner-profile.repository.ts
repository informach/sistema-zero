import {
  type EditLearnerProfileDetailsCommand,
  type LearnerProfileActor,
  LearnerProfileDetailsReceiptSchema,
  LearnerProfileDetailsSchema,
} from '@sistemazero/core/family-identity'
import { and, eq, sql } from 'drizzle-orm'
import { GuardianVersionConflictError } from '../../../domain/family/family.errors'
import type { LearnerProfileRepository } from '../../../domain/ports/learner-profile-repository.port'
import {
  ProfileDetailsRequestConflictError,
  ProfileDetailsVersionConflictError,
} from '../../../domain/profile/profile.errors'
import {
  StudyAccessRequiredError,
  StudyAuthorityUnavailableError,
} from '../../../domain/study-access/errors'
import type { Database } from './db'
import { persistProfileDetails, profileFromRow } from './profile-details-state'
import {
  auditLogs,
  profileDetailsOperations,
  profiles,
  refreshTokenFamilies,
  studyDevices,
  studyGrants,
  users,
} from './schema'
import {
  readCurrentLearnerAuthorization,
  readCurrentStudentSession,
  readCurrentStudyAuthorization,
} from './study-session-state'

function assertWindow(start: Date, end: Date, validUntil: Date) {
  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    !Number.isFinite(validUntil.getTime()) ||
    end < start ||
    end.getTime() >= Math.min(start.getTime() + 2000, validUntil.getTime())
  )
    throw new StudyAuthorityUnavailableError()
}

export class DrizzleLearnerProfileRepository implements LearnerProfileRepository {
  constructor(
    private readonly db: Database,
    private readonly newId: () => string,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async read(actor: LearnerProfileActor) {
    return this.db.transaction(
      async (tx) => {
        const now = this.clock()
        const scope = await readCurrentLearnerAuthorization(
          tx,
          actor.userId,
          actor.profileId,
          actor.sessionId,
          now,
        )
        if (!scope) throw new StudyAccessRequiredError()
        const profile = profileFromRow(scope.profile),
          result = LearnerProfileDetailsSchema.parse({
            profileId: actor.profileId,
            detailsVersion: scope.profile.detailsVersion,
            authorizationVersion: scope.authorizationVersion,
            label: profile.displayName,
            publicNickname: profile.publicNickname,
            whatsapp: profile.whatsapp,
            identityConfirmed: Boolean(profile.identityConfirmedAt && profile.publicNickname),
          })
        assertWindow(now, this.clock(), scope.validUntil)
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async edit(
    actor: LearnerProfileActor,
    command: EditLearnerProfileDetailsCommand,
    requestHash: string,
  ) {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.userId}`}, 0))`,
      )
      await tx.select({ id: users.id }).from(users).where(eq(users.id, actor.userId)).for('update')
      await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, actor.profileId))
        .for('update')
      const hint = await readCurrentStudentSession(tx, actor.userId, actor.sessionId, this.clock())
      if (hint)
        await tx
          .select({ id: studyDevices.id })
          .from(studyDevices)
          .where(eq(studyDevices.id, hint.claim.deviceId))
          .for('update')
      // Suspensão e troca anônimas travam aparelho antes do SID infantil.
      await tx
        .select({ id: refreshTokenFamilies.id })
        .from(refreshTokenFamilies)
        .where(
          and(
            eq(refreshTokenFamilies.id, actor.sessionId),
            eq(refreshTokenFamilies.userId, actor.userId),
          ),
        )
        .for('update')
      if (hint)
        await tx
          .select({ id: studyGrants.id })
          .from(studyGrants)
          .where(eq(studyGrants.id, hint.claim.grantId))
          .for('update')
      const now = this.clock(),
        session = hint
          ? await readCurrentStudentSession(tx, actor.userId, actor.sessionId, now)
          : null
      if (
        hint &&
        (!session ||
          session.claim.deviceId !== hint.claim.deviceId ||
          session.claim.grantId !== hint.claim.grantId)
      )
        throw new StudyAccessRequiredError()
      const scope = session
        ? await readCurrentStudyAuthorization(tx, actor.userId, actor.profileId, session, now)
        : await readCurrentLearnerAuthorization(
            tx,
            actor.userId,
            actor.profileId,
            actor.sessionId,
            now,
          )
      if (!scope || (!hint && scope.authorityKind !== 'owner')) throw new StudyAccessRequiredError()
      if (scope.authorizationVersion !== command.expectedAuthorizationVersion)
        throw new GuardianVersionConflictError()
      const [replay] = await tx
        .select()
        .from(profileDetailsOperations)
        .where(
          and(
            eq(profileDetailsOperations.actorUserId, actor.userId),
            eq(profileDetailsOperations.requestId, command.requestId),
          ),
        )
        .limit(1)
      if (replay) {
        if (replay.profileId !== actor.profileId || replay.requestHash !== requestHash)
          throw new ProfileDetailsRequestConflictError()
        assertWindow(now, this.clock(), scope.validUntil)
        return LearnerProfileDetailsReceiptSchema.parse({
          requestId: replay.requestId,
          profileId: actor.profileId,
          detailsVersion: replay.detailsVersion,
        })
      }
      if (scope.profile.detailsVersion !== command.expectedDetailsVersion)
        throw new ProfileDetailsVersionConflictError()
      const saved = await persistProfileDetails(tx, scope.profile, {
        changes: {
          publicNickname: command.changes.publicNickname,
          whatsapp: command.changes.whatsapp,
        },
        voiceActor: null,
        now,
      })
      if (!saved) throw new Error('O perfil de estudo travado não foi atualizado.')
      await tx.insert(profileDetailsOperations).values({
        actorUserId: actor.userId,
        requestId: command.requestId,
        profileId: actor.profileId,
        requestHash,
        detailsVersion: saved.detailsVersion,
        createdAt: now,
      })
      await tx.insert(auditLogs).values({
        id: this.newId(),
        actorId: actor.userId,
        action: 'auth.profile.self_details_updated',
        method: 'PATCH',
        path: '/auth/kids/profile/details',
        targetId: actor.profileId,
        status: 200,
        requestId: command.requestId,
        createdAt: now,
      })
      assertWindow(now, this.clock(), scope.validUntil)
      return LearnerProfileDetailsReceiptSchema.parse({
        requestId: command.requestId,
        profileId: actor.profileId,
        detailsVersion: saved.detailsVersion,
      })
    })
  }
}
