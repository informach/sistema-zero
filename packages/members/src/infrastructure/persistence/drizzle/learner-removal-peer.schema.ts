import { sql } from 'drizzle-orm'
import { check, integer, jsonb, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'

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

/**
 * O andamento da exclusão em etapas (07/12/2026). Cada etapa do par roda na sua transação e grava
 * aqui, na mesma transação, a próxima etapa e as contagens acumuladas. Se a janela do propósito
 * acaba no meio, o que já foi confirmado fica, e o Auth chama de novo: a exclusão continua da etapa
 * seguinte, sem refazer nem contar duas vezes. Sai quando o recibo é gravado.
 */
export const learnerRemovalPeerProgress = members.table(
  'learner_removal_peer_progress',
  {
    operationId: uuid('operation_id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    requestHash: text('request_hash').notNull(),
    stage: integer('stage').notNull(),
    deleted: jsonb('deleted').$type<Record<string, number>>().notNull(),
    queued: jsonb('queued').$type<Record<string, number>>().notNull(),
    retained: jsonb('retained').$type<Record<string, number>>().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'learner_removal_peer_progress_ck',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.stage} >= 1 and jsonb_typeof(${t.deleted})='object' and jsonb_typeof(${t.queued})='object' and jsonb_typeof(${t.retained})='object'`,
    ),
  ],
)
