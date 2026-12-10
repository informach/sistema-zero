import { sql } from 'drizzle-orm'
import { check, integer, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'

const members = pgSchema('members')

/**
 * Item 10: a retirada das cópias do projeto de casa no bucket privado (`live-home-copies/v1/<vaga>/`)
 * quando a vaga sai (`revoked`) ou é apagada (exclusão da conta ou da criança). Uma linha por vaga;
 * o laço do members apaga o prefixo e marca `delivered_at`. Sem FK: a vaga pode já ter sumido.
 */
export const liveHomeCopyRetirements = members.table(
  'live_home_copy_retirements',
  {
    enrollmentId: uuid('enrollment_id').primaryKey(),
    prefix: text('prefix').notNull(),
    reason: text('reason').$type<'revoked' | 'erased'>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'live_home_copy_retirements_ck',
      sql`${t.prefix} = concat('live-home-copies/v1/', ${t.enrollmentId}::text, '/') and ${t.reason} in ('revoked','erased') and ${t.attempts} >= 0`,
    ),
  ],
)
