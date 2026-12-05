import {
  ActivityDemoNoticeRecipientSchema,
  type ActivityDemoNoticeRequest,
  ActivityDemoNoticeRequestSchema,
} from '@sistemazero/core/activity-demo-notice'
import { and, eq, notExists, sql } from 'drizzle-orm'
import type { ActivityDemoNoticeRecipientReader } from '../../../domain/ports/activity-demo-notice-recipient.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { userDeletionReceipts, users } from './schema'

export class ActivityDemoNoticeRecipientUnavailableError extends Error {
  constructor() {
    super('DestinatÃ¡rio indisponÃ­vel.')
  }
}

/** The original two-second budget starts before acquiring a connection and never renews. */
export class DrizzleActivityDemoNoticeRecipientReader implements ActivityDemoNoticeRecipientReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async read(raw: ActivityDemoNoticeRequest) {
    const request = ActivityDemoNoticeRequestSchema.parse(raw)
    const startedAt = this.clock().getTime()
    const until = startedAt + 2000
    const remaining = () => {
      const now = this.clock().getTime()
      if (!Number.isFinite(startedAt) || !Number.isFinite(now) || now < startedAt || now >= until)
        throw new ActivityDemoNoticeRecipientUnavailableError()
      return Math.max(1, Math.floor(until - now))
    }
    remaining()
    const found = await this.db.transaction(
      async (tx) => {
        await tx.execute(sql`select set_config('statement_timeout', ${`${remaining()}ms`}, true)`)
        await tx.execute(sql`select set_config('lock_timeout', ${`${remaining()}ms`}, true)`)
        remaining()
        const [row] = await tx
          .select({
            email: users.email,
            firstName: users.firstName,
            version: users.version,
            createdAt: sql<string>`to_char(${users.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(users)
          .where(
            and(
              eq(users.id, request.accountId),
              activeAccountPredicate(),
              notExists(
                tx
                  .select({ id: userDeletionReceipts.userId })
                  .from(userDeletionReceipts)
                  .where(eq(userDeletionReceipts.userId, users.id)),
              ),
            ),
          )
          .limit(1)
        remaining()
        return row
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    remaining()
    if (!found) return ActivityDemoNoticeRecipientSchema.parse({ state: 'denied', request })
    return ActivityDemoNoticeRecipientSchema.parse({
      state: 'resolved',
      request,
      accountCreatedAt: found.createdAt,
      userVersion: found.version,
      recipient: { email: found.email, name: found.firstName.trim().slice(0, 200) || 'FamÃ­lia' },
      checkedAt: new Date(startedAt).toISOString(),
      validUntil: new Date(until).toISOString(),
    })
  }
}
