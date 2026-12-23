import { sql } from 'drizzle-orm'
import { check, index, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { multiplayer, reports, rooms } from './schema'

/**
 * MP-48: as decisões da equipe no Admin › Conteúdo › Multiplayer. Cada encerramento de sala pela
 * equipe e cada decisão de denúncia grava quem decidiu (a conta e o papel da borda), quando, o
 * motivo (obrigatório) e a correlação. A borda registra a mesma ação na Auditoria do Admin; aqui
 * fica o motivo, que a Auditoria não guarda. Só inserção: decisão não muda nem some.
 *
 * - `room-close`: a equipe encerrou a sala pela aba Salas;
 * - `report-resolve`: a denúncia foi resolvida sem encerrar a sala;
 * - `report-close-room`: a denúncia foi resolvida encerrando a sala.
 *
 * Uma decisão por denúncia (`moderation_decision_report_uq`): decidir de novo devolve a gravada.
 */
export const moderationDecisions = multiplayer.table(
  'moderation_decisions',
  {
    id: uuid('id').primaryKey(),
    kind: text('kind', { enum: ['room-close', 'report-resolve', 'report-close-room'] }).notNull(),
    roomId: uuid('room_id').references(() => rooms.id, { onDelete: 'set null' }),
    reportId: uuid('report_id').references(() => reports.id, { onDelete: 'set null' }),
    actorAccountId: uuid('actor_account_id').notNull(),
    actorRole: text('actor_role').notNull(),
    reason: text('reason').notNull(),
    correlationId: uuid('correlation_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'moderation_decision_kind_allowed',
      sql`(${t.kind} in ('room-close','report-resolve','report-close-room')) is true`,
    ),
    check(
      'moderation_decision_reason_length',
      sql`(char_length(${t.reason}) between 3 and 500) is true`,
    ),
    check('moderation_decision_role_shape', sql`(${t.actorRole} ~ '^[a-z][a-z_]{0,31}$') is true`),
    uniqueIndex('moderation_decision_report_uq')
      .on(t.reportId)
      .where(sql`${t.reportId} is not null`),
    index('moderation_decision_room_idx').on(t.roomId),
    index('moderation_decision_time_idx').on(t.createdAt),
  ],
)
