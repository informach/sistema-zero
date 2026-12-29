import { isTeamRole } from '@sistemazero/core/identity'
import {
  type LearnerLegacyAccessOriginV2Request,
  LearnerLegacyAccessOriginV2RequestSchema,
  type LearnerLegacyAccessOriginV2Scope,
  LearnerLegacyAccessOriginV2ScopeSchema,
} from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
import { and, eq, sql } from 'drizzle-orm'
import type { LearnerLegacyAccessOriginV2Repository } from '../../../domain/ports/learner-legacy-access-origin-v2.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { readLearnerLegacyOriginContext } from './learner-legacy-access-origin-context'
import { readLegacyPrivateRegistration } from './learner-legacy-origin-facts'
import { users } from './schema'
import type { SupportSessionValidator } from './support-study-scope'

/** Financial provenance only. Global Auth account fences apply to the private current actor; not to a family's historical payer. */
export class DrizzleLearnerLegacyAccessOriginV2Repository
  implements LearnerLegacyAccessOriginV2Repository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    /** Suporte na área da criança (08/12/2026): a régua da sessão `kids.support`. */
    private readonly support?: SupportSessionValidator,
  ) {}
  async read(input: LearnerLegacyAccessOriginV2Request): Promise<LearnerLegacyAccessOriginV2Scope> {
    const request = LearnerLegacyAccessOriginV2RequestSchema.parse(input),
      started = this.clock().getTime()
    let deadline = started + 2000,
      last = started,
      closed = false
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (closed || ![started, at].every(Number.isFinite) || at < last || at >= deadline) {
        closed = true
        throw new StudyAuthorityUnavailableError()
      }
      last = at
      return at
    }
    assertCurrent()
    try {
      const result = await this.db.transaction(
        async (tx) => {
          const beforeRead = async (validUntil?: Date) => {
            if (validUntil) deadline = Math.min(deadline, validUntil.getTime())
            const remaining = Math.max(1, Math.floor(deadline - assertCurrent()))
            await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
            assertCurrent()
          }
          const facts = await readLearnerLegacyOriginContext(
            tx,
            request.actor,
            new Date(started),
            beforeRead,
            this.support,
          )
          let financialOrigin:
            | Extract<LearnerLegacyAccessOriginV2Scope, { state: 'resolved' }>['financialOrigin']
            | null = null
          if (facts?.requiresProfileAllocation)
            financialOrigin = {
              kind: 'profile_allocation',
              accountId: null,
              familyId: facts.family?.familyId ?? null,
            }
          else if (facts?.family)
            financialOrigin = {
              kind: 'family_legacy',
              accountId: facts.family.legacyAccountId,
              familyId: facts.family.familyId,
            }
          else if (facts && request.actor.userId === facts.identity.creatorAccountSnapshotId) {
            const qualified = await readLegacyPrivateRegistration(
              tx,
              request.actor.profileId,
              request.actor.userId,
              beforeRead,
            )
            assertCurrent()
            if (qualified)
              financialOrigin = { kind: 'legacy_private', accountId: request.actor.userId }
          }
          await beforeRead()
          const [account] =
            facts && request.includeTeamAccess === true
              ? await tx
                  .select({ id: users.id, role: users.role, version: users.version })
                  .from(users)
                  .where(and(eq(users.id, request.actor.userId), activeAccountPredicate()))
                  .limit(1)
              : []
          assertCurrent()
          return LearnerLegacyAccessOriginV2ScopeSchema.parse(
            facts && financialOrigin
              ? {
                  state: 'resolved',
                  request,
                  identity: facts.identity,
                  authorizationVersion: facts.authorizationVersion,
                  family: facts.family,
                  financialOrigin,
                  ...(request.includeTeamAccess === true && account && isTeamRole(account.role)
                    ? {
                        teamAccess: {
                          accountId: account.id,
                          role: account.role,
                          userVersion: account.version,
                        },
                      }
                    : {}),
                  checkedAt: new Date(started).toISOString(),
                  validUntil: new Date(deadline).toISOString(),
                }
              : { state: 'denied', request },
          )
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return result
    } catch {
      closed = true
      throw new StudyAuthorityUnavailableError()
    }
  }
}
