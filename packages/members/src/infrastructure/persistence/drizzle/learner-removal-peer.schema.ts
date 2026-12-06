import { sql } from 'drizzle-orm'
import { check, jsonb, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'

const members = pgSchema('members')

/**
 * Recibos do par Members na exclusão definitiva do perfil da criança (06/12/2026). Sem FK para o
 * perfil: é o registro mínimo que fica (contagens, sem conteúdo). Um por operação do Auth.
 */
export const learnerRemovalPeerReceipts = members.table(
  'learner_removal_peer_receipts',
  {
    operationId: uuid('operation_id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    requestHash: text('request_hash').notNull(),
    receipt: jsonb('receipt')
      .$type<import('@sistemazero/core/account-removal/learner').LearnerRemovalPeerReceipt>()
      .notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'learner_removal_peer_receipts_ck',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and jsonb_typeof(${t.receipt})='object'`,
    ),
  ],
)
