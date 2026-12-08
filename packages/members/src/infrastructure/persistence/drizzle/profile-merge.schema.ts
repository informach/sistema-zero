import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

const members = pgSchema('members')

/**
 * Lote M do Sistema Zero Escola: a junção do perfil da escola (S) no perfil da família (F), lado
 * Members. Uma linha por junção do Auth (`run_id`), com o consentimento e o inventário que a
 * aplicação conferiu, o que mudou nos totais de XP e moedas e os recibos da aplicação e da volta.
 * Nunca é apagada: é o registro da junção.
 */
export const profileMergeRuns = members.table(
  'profile_merge_runs',
  {
    runId: uuid('run_id').primaryKey(),
    sourceProfileId: uuid('source_profile_id').notNull(),
    targetProfileId: uuid('target_profile_id').notNull(),
    state: text('state').$type<'applied' | 'reverted'>().notNull(),
    consentHash: text('consent_hash').notNull(),
    inventoryHash: text('inventory_hash'),
    rewardDeltas: jsonb('reward_deltas').$type<Record<string, number>>().notNull(),
    applyReceipt: jsonb('apply_receipt').$type<Record<string, unknown>>(),
    revertReceipt: jsonb('revert_receipt').$type<Record<string, unknown>>(),
    appliedAt: timestamp('applied_at', { withTimezone: true, precision: 6 }),
    revertedAt: timestamp('reverted_at', { withTimezone: true, precision: 6 }),
  },
  (t) => [
    index('profile_merge_runs_source_idx').on(t.sourceProfileId),
    index('profile_merge_runs_target_idx').on(t.targetProfileId),
    check(
      'profile_merge_runs_state_ck',
      sql`${t.state} in ('applied','reverted') and (${t.state} = 'reverted') = (${t.revertedAt} is not null) and ${t.consentHash} ~ '^[0-9a-f]{64}$' and ${t.sourceProfileId} <> ${t.targetProfileId}`,
    ),
  ],
)

/**
 * O livro da junção (o molde da J5): cada linha movida, trocada ou copiada, com a linha inteira de
 * antes (`original`) e a de depois (`after`, o `to_jsonb` que a volta confere). Fica com o par.
 */
export const profileMergeRows = members.table(
  'profile_merge_rows',
  {
    runId: uuid('run_id')
      .notNull()
      .references(() => profileMergeRuns.runId, { onDelete: 'restrict' }),
    seq: integer('seq').notNull(),
    tableName: text('table_name').notNull(),
    op: text('op')
      .$type<
        | 'to_target'
        | 'to_source'
        | 'swap_out'
        | 'swap_in'
        | 'creation_copy'
        | 'creation_replace'
        | 'object_copy'
        | 'reward_adjust'
      >()
      .notNull(),
    original: jsonb('original').$type<Record<string, unknown>>(),
    after: jsonb('after').$type<Record<string, unknown>>(),
  },
  (t) => [
    primaryKey({ name: 'profile_merge_rows_pk', columns: [t.runId, t.seq] }),
    check(
      'profile_merge_rows_op_ck',
      sql`${t.op} in ('to_target','to_source','swap_out','swap_in','creation_copy','creation_replace','object_copy','reward_adjust') and ${t.seq} > 0`,
    ),
  ],
)
