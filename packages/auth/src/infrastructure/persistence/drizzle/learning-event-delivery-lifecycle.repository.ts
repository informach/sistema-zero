import {
  canonicalLearningEventDeliveryLifecycle,
  type LearningEventDeliveryLifecycle,
  type LearningEventDeliveryLifecycleRecord,
  type LearningEventDeliveryLifecycleRequest,
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
  type LearningEventProfileLifecycle,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, inArray, notExists, sql } from 'drizzle-orm'
import type { LearningEventDeliveryLifecycleRepository } from '../../../domain/ports/learning-event-delivery-lifecycle.port'
import { LearningEventDeliveryLifecycleUnavailableError } from '../../../domain/profile/learning-event-delivery-lifecycle.errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { readLearnerProfileLifecycleFacts } from './learner-profile-lifecycle'
import { legacyProfileRegistrationPredicate } from './legacy-profile-read'
import { profiles as profileTable, userDeletionReceipts, users } from './schema'

/** Fonte factual privada: nenhum SID histórico, job fictício ou licença é produzido aqui. */
export class DrizzleLearningEventDeliveryLifecycleRepository
  implements LearningEventDeliveryLifecycleRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(
    input: LearningEventDeliveryLifecycleRequest,
  ): Promise<LearningEventDeliveryLifecycle> {
    const request = LearningEventDeliveryLifecycleRequestSchema.parse(input),
      started = this.clock().getTime(),
      deadline = started + 2000
    let last = started
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (![started, at].every(Number.isFinite) || at < last || at >= deadline)
        throw new LearningEventDeliveryLifecycleUnavailableError()
      last = at
      return at
    }
    assertCurrent()
    try {
      const result = await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const profileIds = request.subjects.flatMap((subject) =>
              subject.kind === 'learner_profile' ? [subject.profileId] : [],
            ),
            accountIds = request.subjects.flatMap((subject) =>
              subject.kind === 'adult_account' ? [subject.accountId] : [],
            ),
            profileRows = await readLearnerProfileLifecycleFacts(tx, profileIds)
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const registrationRows = profileIds.length
            ? await tx
                .select({
                  profileId: profileTable.id,
                  kind: sql<
                    LearningEventProfileLifecycle['registrationKind']
                  >`case when ${profileTable.custodyKind} is not null then 'custody' when (${legacyProfileRegistrationPredicate(false)}) is true then 'legacy_private' else 'unproven' end`,
                })
                .from(profileTable)
                .leftJoin(users, eq(users.id, profileTable.accountUserId))
                .where(inArray(profileTable.id, profileIds))
            : []
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const accountRows = accountIds.length
              ? await tx
                  .select({
                    accountId: users.id,
                    createdAt: sql<string>`to_char(${users.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
                    active: sql<boolean>`(${activeAccountPredicate()}) and ${notExists(tx.select({ id: userDeletionReceipts.userId }).from(userDeletionReceipts).where(eq(userDeletionReceipts.userId, users.id)))}`,
                  })
                  .from(users)
                  .where(inArray(users.id, accountIds))
              : [],
            registrations = new Map(registrationRows.map((row) => [row.profileId, row.kind])),
            profiles = new Map(
              profileRows.map((row) => [
                row.profileId,
                row.profile
                  ? {
                      ...row.profile,
                      registrationKind: registrations.get(row.profileId) ?? 'unproven',
                    }
                  : null,
              ]),
            ),
            accounts = new Map(
              accountRows.map((row) => [
                row.accountId,
                { active: row.active, createdAt: row.createdAt },
              ]),
            ),
            records: LearningEventDeliveryLifecycleRecord[] = request.subjects.map((subject) =>
              subject.kind === 'adult_account'
                ? { ...subject, account: accounts.get(subject.accountId) ?? null }
                : { ...subject, profile: profiles.get(subject.profileId) ?? null },
            ),
            frame = LearningEventDeliveryLifecycleSchema.parse({
              source: 'auth-learning-event-delivery-lifecycle-v1',
              request,
              records,
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
              snapshotHash: sha256Hex(
                canonicalLearningEventDeliveryLifecycle({ request, records }),
              ),
            })
          assertCurrent()
          return frame
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return result
    } catch {
      throw new LearningEventDeliveryLifecycleUnavailableError()
    }
  }
}
