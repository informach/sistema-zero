import {
  canonicalPensaParticipantFacts,
  type PensaParticipantFacts,
  type PensaParticipantFactsRequest,
  PensaParticipantFactsRequestSchema,
  PensaParticipantFactsSchema,
} from '@sistemazero/core/pensa-participant-facts'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import type { PensaParticipantFactsRepository } from '../../../domain/ports/pensa-participant-facts.port'
import { PensaParticipantFactsUnavailableError } from '../../../domain/profile/pensa-participant-facts.errors'
import type { Database } from './db'
import {
  readLearnerCreationIntent,
  readLearnerFamilyOrigin,
  readLegacyPrivateRegistration,
} from './learner-legacy-origin-facts'
import { readLearnerProfileLifecycleFacts } from './learner-profile-lifecycle'
import {
  readLearnerProfileRegistrationFacts,
  readLearningAccountLifecycleFacts,
} from './learning-event-lifecycle-facts'
import { profiles } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Result = PensaParticipantFacts['result']
/** Não autentica terceiro, inventa Study ou concede projeto; o chamador comprova aceite próprio. */
export class DrizzlePensaParticipantFactsRepository implements PensaParticipantFactsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: PensaParticipantFactsRequest): Promise<PensaParticipantFacts> {
    const request = PensaParticipantFactsRequestSchema.parse(input),
      started = this.clock().getTime(),
      deadline = Math.min(started + 2000, Date.parse(request.window.validUntil))
    let last = started,
      closed = false
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (
        closed ||
        ![started, at, deadline].every(Number.isFinite) ||
        Date.parse(request.window.checkedAt) > started ||
        at < last ||
        at >= deadline
      ) {
        closed = true
        throw new PensaParticipantFactsUnavailableError()
      }
      last = at
      return at
    }
    assertCurrent()
    try {
      const frame = await this.db.transaction(
        async (tx) => {
          const beforeSql = async () => {
            const remaining = Math.max(1, Math.floor(deadline - assertCurrent()))
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            assertCurrent()
          }
          const result = await this.observe(tx, request, beforeSql)
          assertCurrent()
          return PensaParticipantFactsSchema.parse({
            source: 'auth-pensa-participant-facts-v1',
            request,
            result,
            checkedAt: request.window.checkedAt,
            validUntil: new Date(deadline).toISOString(),
            snapshotHash: sha256Hex(canonicalPensaParticipantFacts({ request, result })),
          })
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return frame
    } catch {
      closed = true
      throw new PensaParticipantFactsUnavailableError()
    }
  }
  private async observe(
    tx: Tx,
    request: PensaParticipantFactsRequest,
    beforeSql: () => Promise<void>,
  ): Promise<Result> {
    const { identity, generationCreatedAt } = request.target
    await beforeSql()
    if (identity.kind === 'adult_account') {
      const [account] = await readLearningAccountLifecycleFacts(tx, [identity.accountId])
      if (!account) return { state: 'not_current', reason: 'absent' }
      if (account.createdAt !== generationCreatedAt)
        return { state: 'not_current', reason: 'generation_changed' }
      return {
        state: 'observed',
        lifecycle: {
          kind: 'adult_account',
          accountId: identity.accountId,
          account: { active: account.active, createdAt: account.createdAt },
        },
        financialOrigin: { state: 'known', kind: 'adult_self', accountId: identity.accountId },
      }
    }
    const [record] = await readLearnerProfileLifecycleFacts(tx, [identity.profileId]),
      profile = record?.profile
    if (!profile) return { state: 'not_current', reason: 'absent' }
    if (profile.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId)
      return { state: 'not_current', reason: 'origin_changed' }
    if (profile.createdAt !== generationCreatedAt)
      return { state: 'not_current', reason: 'generation_changed' }
    const intent = await readLearnerCreationIntent(tx, identity.profileId, beforeSql)
    if (intent && intent.creator !== profile.creatorAccountSnapshotId)
      throw new PensaParticipantFactsUnavailableError()
    await beforeSql()
    const [registration] = await readLearnerProfileRegistrationFacts(tx, [identity.profileId])
    if (!registration) throw new PensaParticipantFactsUnavailableError()
    const lifecycle = {
      kind: 'learner_profile' as const,
      profileId: identity.profileId,
      profile: { ...profile, registrationKind: registration.kind },
    }
    if (registration.kind === 'unproven')
      return {
        state: 'observed',
        lifecycle,
        financialOrigin: { state: 'unqualified', reason: 'registration_unproven' },
      }
    await beforeSql()
    const [metadata] = await tx
      .select({ familyId: profiles.familyId })
      .from(profiles)
      .where(eq(profiles.id, identity.profileId))
      .limit(1)
    if (!metadata) throw new PensaParticipantFactsUnavailableError()
    const family = await readLearnerFamilyOrigin(tx, metadata.familyId, beforeSql)
    if (metadata.familyId && !family) throw new PensaParticipantFactsUnavailableError()
    if (family)
      return {
        state: 'observed',
        lifecycle,
        financialOrigin: {
          state: 'known',
          kind: 'family_legacy',
          familyId: family.familyId,
          familyState: family.state,
          accountId: family.legacyAccountId,
        },
      }
    if (
      registration.kind === 'legacy_private' &&
      (await readLegacyPrivateRegistration(
        tx,
        identity.profileId,
        profile.creatorAccountSnapshotId,
        beforeSql,
      ))
    )
      return {
        state: 'observed',
        lifecycle,
        financialOrigin: {
          state: 'known',
          kind: 'legacy_private',
          accountId: profile.creatorAccountSnapshotId,
        },
      }
    return {
      state: 'observed',
      lifecycle,
      financialOrigin: {
        state: 'unqualified',
        reason: 'financial_source_unproven',
      },
    }
  }
}
