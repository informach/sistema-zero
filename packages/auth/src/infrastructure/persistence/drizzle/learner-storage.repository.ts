import {
  type LearnerStorageScopeRequest,
  LearnerStorageScopeRequestSchema,
  LearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import type { LearnerStorageRepository } from '../../../domain/ports/learner-storage-repository.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { familyDependencyFact } from './family-dependency-fact'
import { readLearnerStorageProvenance } from './learner-storage-provenance'
import { profileCreationIntents } from './schema'
import { readCurrentLearnerAuthorization } from './study-session-state'
import { readSupportStudyScope, type SupportSessionValidator } from './support-study-scope'

/** Reuses the owning current study predicates; no second authority or legacy owner fallback. */
export class DrizzleLearnerStorageRepository implements LearnerStorageRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    /**
     * Suporte na área da criança (08/12/2026): a sessão `kids.support` conferida pela régua dela
     * (operador, guarda e autorização `support_access`). Sem isso, a sessão de suporte é recusada.
     */
    private readonly support?: SupportSessionValidator,
  ) {}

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
          const learner = await readCurrentLearnerAuthorization(
            tx,
            actor.userId,
            actor.profileId,
            actor.sessionId,
            at,
            async (validUntil) => {
              if (validUntil) deadline = Math.min(deadline, validUntil.getTime())
              await budget()
            },
          )
          // O suporte continua em fonte própria, somente leitura e com consentimento atual.
          const support = learner ? null : await readSupportStudyScope(tx, this.support, actor, at)
          const scope = learner ?? support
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
            const familyDependency = familyDependencyFact(actor.profileId, scope.profile, at)
            if (
              familyDependency.state === 'known' &&
              Date.parse(familyDependency.dependentUntil) > started
            )
              deadline = Math.min(deadline, Date.parse(familyDependency.dependentUntil))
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
              familyDependency,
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
