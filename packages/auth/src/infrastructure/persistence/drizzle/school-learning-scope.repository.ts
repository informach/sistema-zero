import {
  SchoolLearningScopeRequestSchema,
  SchoolLearningScopeSchema,
} from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import type { SchoolLearningScopeRepository } from '../../../domain/ports/school-learning-scope.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { institutionLearnerProfiles, institutionSchoolSessions } from './schema'
import { currentSchoolSession } from './school-session-state'

/** Read-only Auth fact. No account is created or substituted for the school principal. */
export class DrizzleSchoolLearningScopeRepository implements SchoolLearningScopeRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: Parameters<SchoolLearningScopeRepository['read']>[0]) {
    const request = SchoolLearningScopeRequestSchema.parse(input),
      started = this.clock().getTime()
    let last = started,
      deadline = started + 2000
    const current = () => {
      const now = this.clock().getTime()
      if (![started, now, deadline].every(Number.isFinite) || now < last || now >= deadline)
        throw new StudyAuthorityUnavailableError()
      last = now
      return now
    }
    current()
    try {
      const result = await this.db.transaction(
        async (tx) => {
          const budget = async () => {
            const remaining = Math.max(1, Math.floor(deadline - current()))
            await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
            current()
          }
          const denied = () => SchoolLearningScopeSchema.parse({ state: 'denied', request })
          await budget()
          const [stored] = await tx
            .select({
              deviceId: institutionSchoolSessions.deviceId,
              badgeId: institutionSchoolSessions.badgeId,
            })
            .from(institutionSchoolSessions)
            .where(eq(institutionSchoolSessions.id, request.sessionId))
            .limit(1)
          if (!stored) return denied()
          await budget()
          const [session] = await currentSchoolSession(
            tx,
            {
              kind: 'school',
              sessionId: request.sessionId,
              institutionId: request.institutionId,
              deviceId: stored.deviceId,
              badgeId: stored.badgeId,
            },
            request.profileId,
            new Date(started),
          )
          if (!session) return denied()
          deadline = Math.min(
            deadline,
            session.expiresAt.getTime(),
            session.idleExpiresAt.getTime(),
            session.deviceExpiresAt.getTime(),
            session.badgeExpiresAt.getTime(),
          )
          await budget()
          const [original] = await tx
            .select({
              institutionId: institutionLearnerProfiles.institutionId,
              registrationId: institutionLearnerProfiles.registrationId,
            })
            .from(institutionLearnerProfiles)
            .where(eq(institutionLearnerProfiles.provisionalProfileId, request.profileId))
            .limit(1)
          // Revisão final: o perfil que nasceu numa escola só aprende pelo crachá dessa escola. O
          // crachá da escola B para um perfil de origem A (a família assumiu o perfil de A e o ligou
          // em B) é recusado: a origem escolar nunca troca de escola nem vira a da conta.
          if (
            original &&
            original.institutionId.toLowerCase() !== request.institutionId.toLowerCase()
          )
            return denied()
          if (!original && !session.creatorAccountId) throw new StudyAuthorityUnavailableError()
          current()
          return SchoolLearningScopeSchema.parse({
            state: 'resolved',
            request,
            identity: original
              ? {
                  kind: 'learner_profile',
                  profileId: request.profileId,
                  creatorAccountSnapshotId: null,
                  provenance: { kind: 'institution', ...original },
                }
              : {
                  kind: 'learner_profile',
                  profileId: request.profileId,
                  creatorAccountSnapshotId: session.creatorAccountId,
                },
            principal: { kind: 'learner_profile', profileId: request.profileId },
            generationCreatedAt: session.profileCreatedAt,
            authorizationVersion: session.authorizationVersion,
            registrationId: session.registrationId,
            deviceId: session.deviceId,
            badgeId: session.badgeId,
            checkedAt: new Date(started).toISOString(),
            validUntil: new Date(deadline).toISOString(),
          })
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      current()
      return result
    } catch {
      throw new StudyAuthorityUnavailableError()
    }
  }
}
