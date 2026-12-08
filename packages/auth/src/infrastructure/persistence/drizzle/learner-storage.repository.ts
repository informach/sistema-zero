import {
  type LearnerStorageScopeRequest,
  LearnerStorageScopeRequestSchema,
  LearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { and, eq, gt, isNotNull, isNull, sql } from 'drizzle-orm'
import type { LearnerStorageRepository } from '../../../domain/ports/learner-storage-repository.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { readLearnerStorageProvenance } from './learner-storage-provenance'
import { profileCreationIntents, profiles, refreshTokenFamilies } from './schema'
import { readCurrentStudentSession, readCurrentStudyAuthorization } from './study-session-state'

/** Reuses the owning current study predicates; no second authority or legacy owner fallback. */
export class DrizzleLearnerStorageRepository implements LearnerStorageRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    /**
     * Suporte na área da criança (08/12/2026): a sessão `kids.support` conferida pela régua dela
     * (operador, guarda e autorização `support_access`). Sem isso, a sessão de suporte é recusada.
     */
    private readonly support?: {
      validateSession(
        claim: KidsSessionClaim,
        accountUserId: string,
        profileId: string,
        actorUserId: string | undefined,
        now: Date,
      ): Promise<boolean>
    },
  ) {}

  /** O escopo da criança vista pela sessão de suporte, ou `null`. */
  private async supportScope(
    tx: Parameters<Parameters<Database['transaction']>[0]>[0],
    actor: LearnerStorageScopeRequest,
    at: Date,
  ) {
    if (!this.support) return null
    const [family] = await tx
      .select({
        kidsContext: refreshTokenFamilies.kidsContext,
        actorId: refreshTokenFamilies.impersonatorUserId,
        expiresAt: refreshTokenFamilies.expiresAt,
      })
      .from(refreshTokenFamilies)
      .where(
        and(
          eq(refreshTokenFamilies.id, actor.sessionId),
          eq(refreshTokenFamilies.userId, actor.userId),
          isNull(refreshTokenFamilies.revokedAt),
          isNull(refreshTokenFamilies.desktopContext),
          isNotNull(refreshTokenFamilies.impersonatorUserId),
          eq(refreshTokenFamilies.impersonationWritable, false),
          gt(refreshTokenFamilies.expiresAt, at),
        ),
      )
      .limit(1)
    if (family?.kidsContext?.kind !== 'support' || family.kidsContext.sessionId !== actor.sessionId)
      return null
    if (
      !(await this.support.validateSession(
        family.kidsContext,
        actor.userId,
        actor.profileId,
        family.actorId ?? undefined,
        at,
      ))
    )
      return null
    const [profile] = await tx.select().from(profiles).where(eq(profiles.id, actor.profileId))
    const guardian = await readGuardianAuthority(
      tx,
      actor.userId,
      actor.profileId,
      'read_progress',
      at,
      true,
    )
    if (!profile?.accountUserId || !guardian) return null
    return {
      profile: { ...profile, accountUserId: profile.accountUserId },
      authorizationVersion: guardian.guardian.authorizationVersion,
      validUntil: new Date(
        Math.min(family.expiresAt.getTime(), guardian.validUntil?.getTime() ?? Infinity),
      ),
    }
  }

  async read(input: LearnerStorageScopeRequest) {
    const actor = LearnerStorageScopeRequestSchema.parse(input),
      started = this.clock().getTime()
    let deadline = started + 2000,
      last = started
    const current = () => {
      const now = this.clock().getTime()
      if (![started, now].every(Number.isFinite) || now < last || now >= deadline)
        throw new StudyAuthorityUnavailableError()
      last = now
      return now
    }
    current()
    return this.db
      .transaction(
        async (tx) => {
          const budget = async () => {
            const remaining = Math.max(1, Math.floor(deadline - current()))
            await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
            current()
          }
          const at = new Date(started)
          await budget()
          const session = await readCurrentStudentSession(tx, actor.userId, actor.sessionId, at)
          // Sem a sessão de estudo da criança, a sessão de suporte (só leitura) pela régua dela.
          const support = session ? null : await this.supportScope(tx, actor, at)
          const scope = support
            ? support
            : session
              ? await readCurrentStudyAuthorization(
                  tx,
                  actor.userId,
                  actor.profileId,
                  session,
                  at,
                  async (validUntil) => {
                    if (validUntil) deadline = Math.min(deadline, validUntil.getTime())
                    await budget()
                  },
                )
              : null
          let result = LearnerStorageScopeSchema.parse({ state: 'denied', actor })
          if (scope) {
            await budget()
            const [intent] = await tx
              .select({ creator: profileCreationIntents.userId })
              .from(profileCreationIntents)
              .where(eq(profileCreationIntents.profileId, actor.profileId))
              .limit(1)
            // account_user_id is retained historical provenance; another guardian never replaces it.
            if (intent && intent.creator !== scope.profile.accountUserId)
              throw new StudyAuthorityUnavailableError()
            deadline = Math.min(deadline, scope.validUntil.getTime())
            const provenance = await readLearnerStorageProvenance(
              tx,
              scope.profile.id,
              intent?.creator ?? scope.profile.accountUserId,
              budget,
            )
            result = LearnerStorageScopeSchema.parse({
              state: 'resolved',
              actor,
              verifiedActor: {
                kind: 'learner',
                actorId: actor.userId,
                sessionId: actor.sessionId,
                effectiveProfileId: scope.profile.id,
                // Current learner custody, not the authorizer's financial membership.
                familyId: scope.profile.familyId,
                // The student reader excludes impersonation and desktop sessions; the support
                // reader marks its own session as the support case (read only).
                supportCaseId: support ? actor.sessionId : null,
                authorizationVersion: scope.authorizationVersion,
              },
              identity: provenance.identity,
              ...(provenance.identity.creatorAccountSnapshotId === null
                ? { authCreatedAtUTC6: provenance.authCreatedAtUTC6 }
                : {}),
              authorizationVersion: scope.authorizationVersion,
              checkedAt: at.toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          }
          current()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      .then((result) => {
        current()
        return result
      })
      .catch(() => {
        throw new StudyAuthorityUnavailableError()
      })
  }
}
