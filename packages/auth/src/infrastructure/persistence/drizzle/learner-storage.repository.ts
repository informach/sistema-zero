import {
  type LearnerStorageScopeRequest,
  LearnerStorageScopeRequestSchema,
  LearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import type { LearnerStorageRepository } from '../../../domain/ports/learner-storage-repository.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import { readAuthSnapshot } from './auth-read-snapshot'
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
    const { includeAdultSelf, ...actor } = LearnerStorageScopeRequestSchema.parse(input)
    return readAuthSnapshot(this.db, this.clock, async (tx, window) => {
      const at = window.now
      const beforeRead = async (validUntil?: Date) => {
        window.narrow(validUntil ?? null)
        await window.budget()
      }
      const authorization = await readCurrentLearnerAuthorization(
        tx,
        actor.userId,
        actor.profileId,
        actor.sessionId,
        at,
        beforeRead,
      )
      // Sessão regular usa a fonte própria de titularidade, nunca uma identidade Kids fictícia.
      const learner = authorization?.sessionKind === 'study' ? authorization : null
      // O suporte continua em fonte própria, somente leitura e com consentimento atual.
      const support = authorization
        ? null
        : await readSupportStudyScope(tx, this.support, actor, at, beforeRead)
      const scope = learner ?? support
      let result = LearnerStorageScopeSchema.parse({ state: 'denied', actor })
      if (scope) {
        await beforeRead(scope.validUntil)
        const [intent] = await tx
          .select({ creator: profileCreationIntents.userId })
          .from(profileCreationIntents)
          .where(eq(profileCreationIntents.profileId, actor.profileId))
          .limit(1)
        // account_user_id is retained historical provenance; another guardian never replaces it.
        if (intent && intent.creator !== scope.profile.accountUserId)
          throw new StudyAuthorityUnavailableError()
        const provenance = await readLearnerStorageProvenance(
          tx,
          scope.profile.id,
          intent?.creator ?? scope.profile.accountUserId,
          beforeRead,
        )
        const familyDependency = familyDependencyFact(actor.profileId, scope.profile, at)
        if (
          familyDependency.state === 'known' &&
          Date.parse(familyDependency.dependentUntil) > at.getTime()
        )
          window.narrow(new Date(familyDependency.dependentUntil))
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
          ...(includeAdultSelf && learner?.adultSelf ? { adultSelf: learner.adultSelf } : {}),
          familyDependency,
          ...(provenance.identity.creatorAccountSnapshotId === null
            ? { authCreatedAtUTC6: provenance.authCreatedAtUTC6 }
            : {}),
          authorizationVersion: scope.authorizationVersion,
          checkedAt: at.toISOString(),
          validUntil: window.validUntil(),
        })
      }
      return result
    }).catch(() => {
      throw new StudyAuthorityUnavailableError()
    })
  }
}
