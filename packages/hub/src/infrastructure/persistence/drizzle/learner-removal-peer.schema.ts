import { sql } from 'drizzle-orm'
import { check, integer, jsonb, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'

const hub = pgSchema('hub')

/**
 * Recibos do par Hub na exclusão definitiva do perfil da criança (06/12/2026). Sem FK: é o
 * registro mínimo que fica (contagens, sem conteúdo). Um por operação do Auth.
 */
export const learnerRemovalPeerReceipts = hub.table(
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
      'hub_learner_removal_receipts_ck',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and jsonb_typeof(${t.receipt})='object'`,
    ),
  ],
)

/**
 * Os anexos da criança no R2 UGC (`hub/<perfil>/...`): o hub só guarda metadados, e não havia
 * retirada dos arquivos. Uma linha por criança excluída; o trabalhador do member-shell apaga o
 * prefixo e confirma.
 */
export const learnerAttachmentCleanups = hub.table(
  'learner_attachment_cleanups',
  {
    profileId: uuid('profile_id').primaryKey(),
    prefix: text('prefix').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'hub_learner_attachment_prefix_ck',
      sql`${t.prefix} = concat('hub/', ${t.profileId}::text, '/') and ${t.attempts} >= 0`,
    ),
  ],
)

/**
 * Os arquivos de anexos que OUTRAS pessoas puseram nos jogos e comentários da criança excluída:
 * as linhas saem em cascata com o jogo, e a chave exata vai para esta fila (revisão do lote 6). O
 * trabalhador do member-shell apaga o objeto no R2 UGC e confirma a tentativa arrendada.
 */
export const attachmentObjectCleanups = hub.table(
  'attachment_object_cleanups',
  {
    storageKey: text('storage_key').primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'hub_attachment_object_cleanups_ck',
      sql`${t.storageKey} ~ '^hub/[0-9a-f-]{36}/[0-9a-f-]{36}[.][a-z0-9]{1,8}$' and ${t.attempts} >= 0`,
    ),
  ],
)
