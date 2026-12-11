import {
  canonicalGuardianSubjectContext,
  GUARDIAN_SUBJECT_PERMISSION,
  type GuardianSubjectContextFrame,
  type GuardianSubjectContextRequest,
  GuardianSubjectContextRequestSchema,
  GuardianSubjectContextSchema,
  type GuardianSubjectDecision,
} from '@sistemazero/core/guardian-subject-context'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import type { GuardianSubjectContextRepository } from '../../../domain/ports/guardian-subject-context.port'
import { GuardianSubjectContextUnavailableError } from '../../../domain/profile/guardian-subject-context.errors'
import type { Database } from './db'
import { guardianMinorAgePredicate, guardianParentalAgeDeadline } from './guardian-age-state'
import {
  guardianAuthorityDeadline,
  guardianAuthorityMatchesActivation,
} from './guardian-authority-state'
import { readLearnerProfileLifecycleFacts } from './learner-profile-lifecycle'
import { readLearnerProfileRegistrationFacts } from './learning-event-lifecycle-facts'
import { readCurrentParentSession } from './parent-session-state'
import { guardianAuthorities, profileGuardians, profiles } from './schema'

/** Guarda e geração no mesmo RR; não exige Study/admissão para configurar segurança. */
export class DrizzleGuardianSubjectContextRepository implements GuardianSubjectContextRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: GuardianSubjectContextRequest): Promise<GuardianSubjectContextFrame> {
    const request = GuardianSubjectContextRequestSchema.parse(input),
      started = this.clock().getTime()
    let deadline = Math.min(
        started + 2000,
        Date.parse(request.validUntil),
        Date.parse(request.sessionExpiresAt),
      ),
      last = started,
      closed = false
    const current = () => {
      const at = this.clock().getTime()
      if (
        closed ||
        ![started, at, deadline].every(Number.isFinite) ||
        at < last ||
        Date.parse(request.checkedAt) > started ||
        at >= deadline
      ) {
        closed = true
        throw new GuardianSubjectContextUnavailableError()
      }
      last = at
      return at
    }
    try {
      current()
      const result = await this.db.transaction(
        async (tx) => {
          const beforeSql = async () => {
            const remaining = Math.max(1, Math.floor(deadline - current()))
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            current()
          }
          const build = (decision: GuardianSubjectDecision) => {
            current()
            const payload = {
              source: 'auth-guardian-subject-context-v1',
              request,
              decision,
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
            }
            return GuardianSubjectContextSchema.parse({
              ...payload,
              snapshotHash: sha256Hex(canonicalGuardianSubjectContext(payload)),
            })
          }
          await beforeSql()
          const parent = await readCurrentParentSession(
            tx,
            request.actor.userId,
            request.actor.sessionId,
            new Date(current()),
          )
          current()
          if (!parent || parent.authenticatedAt > Math.floor(current() / 1000))
            return build({ state: 'denied' })
          deadline = Math.min(deadline, Date.parse(parent.expiresAt))
          current()
          await beforeSql()
          const [row] = await readLearnerProfileLifecycleFacts(tx, [request.profileId]),
            profile = row?.profile
          current()
          if (profile?.status !== 'active') return build({ state: 'denied' })
          await beforeSql()
          const [registration] = await readLearnerProfileRegistrationFacts(tx, [request.profileId])
          current()
          if (!registration) throw new GuardianSubjectContextUnavailableError()
          await beforeSql()
          const ageAt = new Date(current())
          const [ageProfile] = await tx
            .select({ birthDate: profiles.birthDate })
            .from(profiles)
            .where(and(eq(profiles.id, request.profileId), guardianMinorAgePredicate(ageAt)))
            .limit(1)
          if (!ageProfile) return build({ state: 'denied' })
          deadline = Math.min(
            deadline,
            guardianParentalAgeDeadline(ageProfile.birthDate, ageAt, null)?.getTime() ?? Infinity,
          )
          current()
          if (
            registration.kind === 'legacy_private' &&
            profile.creatorAccountSnapshotId === request.actor.userId
          )
            return build({
              state: 'resolved',
              profile: { ...profile, status: 'active', registrationKind: 'legacy_private' },
              authority: {
                kind: 'legacy_private',
                userVersion: parent.actor.authorizationVersion - 1,
              },
            })
          if (
            registration.kind !== 'custody' ||
            !profile.custody ||
            !['family_account', 'recovery_pending'].includes(profile.custody.kind)
          )
            return build({ state: 'denied' })
          await beforeSql()
          const now = new Date(current())
          const [guard] = await tx
            .select({
              role: profileGuardians.role,
              authorizationVersion: profileGuardians.authorizationVersion,
              authorityDecisionRef: profileGuardians.authorityDecisionRef,
              endsAt: profileGuardians.endsAt,
              authorityExpiresAt: guardianAuthorityDeadline(),
            })
            .from(profileGuardians)
            .innerJoin(
              guardianAuthorities,
              and(
                eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
                eq(guardianAuthorities.profileId, profileGuardians.profileId),
                eq(guardianAuthorities.userId, profileGuardians.userId),
                guardianAuthorityMatchesActivation(now),
                eq(guardianAuthorities.state, 'confirmed'),
                lte(guardianAuthorities.assessedAt, now),
                or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
              ),
            )
            .where(
              and(
                eq(profileGuardians.profileId, request.profileId),
                eq(profileGuardians.userId, request.actor.userId),
                eq(profileGuardians.state, 'active'),
                lte(profileGuardians.startsAt, now),
                or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
                sql`${GUARDIAN_SUBJECT_PERMISSION} = any(${profileGuardians.permissions})`,
              ),
            )
            .limit(1)
          current()
          if (!guard) return build({ state: 'denied' })
          deadline = Math.min(
            deadline,
            guard.endsAt?.getTime() ?? Infinity,
            guard.authorityExpiresAt?.getTime() ?? Infinity,
          )
          current()
          return build({
            state: 'resolved',
            profile: { ...profile, status: 'active', registrationKind: 'custody' },
            authority: {
              kind: 'guardianship',
              permission: GUARDIAN_SUBJECT_PERMISSION,
              role: guard.role,
              authorizationVersion: guard.authorizationVersion,
              authorityDecisionRef: guard.authorityDecisionRef,
            },
          })
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      current()
      return result
    } catch {
      closed = true
      throw new GuardianSubjectContextUnavailableError()
    }
  }
}
