import {
  type ConversationDeliveryLifecycle,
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
import { readLearnerProfileLifecycleFacts } from './learner-profile-lifecycle'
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
          const records = await readLearnerProfileLifecycleFacts(tx, request.profileIds),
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
