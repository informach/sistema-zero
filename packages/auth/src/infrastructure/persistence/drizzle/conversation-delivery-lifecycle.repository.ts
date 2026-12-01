import {
  type ConversationDeliveryLifecycle,
  type ConversationDeliveryLifecycleRecord,
  type ConversationDeliveryLifecycleRequest,
  ConversationDeliveryLifecycleRequestSchema,
  ConversationDeliveryLifecycleSchema,
  canonicalConversationDeliveryLifecycle,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import type { ConversationDeliveryLifecycleRepository } from '../../../domain/ports/conversation-delivery-lifecycle.port'
import { ConversationDeliveryLifecycleUnavailableError } from '../../../domain/profile/conversation-delivery-lifecycle.errors'
import type { Database } from './db'
import { learnerProfileCustodySql } from './learner-profile-custody'
import { profiles } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'

/** Actual current facts only. The caller must validate its persisted accepted operation before effects. */
export class DrizzleConversationDeliveryLifecycleRepository
  implements ConversationDeliveryLifecycleRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: ConversationDeliveryLifecycleRequest): Promise<ConversationDeliveryLifecycle> {
    const request = ConversationDeliveryLifecycleRequestSchema.parse(input),
      started = this.clock().getTime(),
      deadline = started + 2000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(started) || !Number.isFinite(at) || at < started || at >= deadline)
        throw new ConversationDeliveryLifecycleUnavailableError()
      return at
    }
    assertCurrent()
    try {
      return await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          await tx.execute(sql`set local time zone 'UTC'`)
          const ids = sql.join(
              request.profileIds.map((id) => sql`${id}::uuid`),
              sql`, `,
            ),
            rows = await tx.execute<
              ConversationDeliveryLifecycleRecord & Record<string, unknown>
            >(sql`
            with wanted as(select id,ord from unnest(array[${ids}]::uuid[]) with ordinality as target(id,ord))
            select wanted.id as "profileId",case when p.id is null then null else jsonb_build_object(
              'profileId',p.id,'creatorAccountSnapshotId',p.account_user_id,'status',p.status,'admissionState',p.admission_state,
              'detailsVersion',p.details_version,'createdAt',to_char(p.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
              'custody',${learnerProfileCustodySql()}
            ) end as profile from wanted left join ${profiles} p on p.id=wanted.id order by wanted.ord`),
            records = Array.from(rows),
            result = ConversationDeliveryLifecycleSchema.parse({
              source: 'auth-conversation-delivery-lifecycle-v1',
              request,
              records,
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
              snapshotHash: sha256Hex(canonicalConversationDeliveryLifecycle({ request, records })),
            })
          assertCurrent()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      if (isSqlWindowFailure(cause)) throw new ConversationDeliveryLifecycleUnavailableError()
      throw cause
    }
  }
}
