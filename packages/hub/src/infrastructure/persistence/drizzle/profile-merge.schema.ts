import { sql } from 'drizzle-orm'
import { check, index, jsonb, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'

const hub = pgSchema('hub')

/**
 * Lote M do Sistema Zero Escola: a junção do perfil da escola (S) no perfil da família (F), lado
 * Hub. Uma linha por junção do Auth, com o consentimento, o inventário conferido, o livro (cada
 * linha movida, com a de antes e a de depois) e os recibos da aplicação e da volta. Nunca é apagada.
 */
export const profileMergeReceipts = hub.table(
  'profile_merge_receipts',
  {
    runId: uuid('run_id').primaryKey(),
    sourceProfileId: uuid('source_profile_id').notNull(),
    targetProfileId: uuid('target_profile_id').notNull(),
    state: text('state').$type<'applied' | 'reverted'>().notNull(),
    consentHash: text('consent_hash').notNull(),
    inventoryHash: text('inventory_hash'),
    rows: jsonb('rows').$type<unknown[]>().notNull(),
    applyReceipt: jsonb('apply_receipt').$type<Record<string, unknown>>(),
    revertReceipt: jsonb('revert_receipt').$type<Record<string, unknown>>(),
    appliedAt: timestamp('applied_at', { withTimezone: true, precision: 6 }),
    revertedAt: timestamp('reverted_at', { withTimezone: true, precision: 6 }),
  },
  (t) => [
    index('profile_merge_receipts_source_idx').on(t.sourceProfileId),
    check(
      'profile_merge_receipts_state_ck',
      sql`${t.state} in ('applied','reverted') and (${t.state} = 'reverted') = (${t.revertedAt} is not null) and ${t.consentHash} ~ '^[0-9a-f]{64}$' and ${t.sourceProfileId} <> ${t.targetProfileId}`,
    ),
  ],
)
