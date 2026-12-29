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

/**
 * Multiplayer na escola (23/12/2026): o registro da turma. Cada vez que a equipe da escola encerra
 * uma sala da turma ou tira um aluno dela (e cada sala que o combinado desligado encerra) grava a
 * escola, a turma, a sala, quem fez (a conta, o papel conferido no serviço das escolas e o primeiro
 * nome que a tela mostra), o motivo e a hora. Os apelidos do crachá ficam como eram na hora (a sala
 * fechada some das listas). Só inserção: o registro não muda nem some. A borda grava a mesma ação na
 * Auditoria do Admin.
 */
export const schoolRoomActions = multiplayer.table(
  'school_room_actions',
  {
    id: uuid('id').primaryKey(),
    kind: text('kind', { enum: ['close', 'remove'] }).notNull(),
    institutionId: uuid('institution_id').notNull(),
    classId: uuid('class_id').notNull(),
    roomId: uuid('room_id').references(() => rooms.id, { onDelete: 'set null' }),
    roomLabel: text('room_label').notNull(),
    title: text('title'),
    targetProfileId: uuid('target_profile_id'),
    targetLabel: text('target_label'),
    actorAccountId: uuid('actor_account_id').notNull(),
    actorRole: text('actor_role', { enum: ['professor', 'coordenacao'] }).notNull(),
    actorLabel: text('actor_label').notNull(),
    reason: text('reason', {
      enum: ['other-activity', 'room-behavior', 'other', 'switched-off'],
    }).notNull(),
    reasonText: text('reason_text'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('school_room_action_kind_allowed', sql`(${t.kind} in ('close','remove')) is true`),
    check(
      'school_room_action_role_allowed',
      sql`(${t.actorRole} in ('professor','coordenacao')) is true`,
    ),
    check(
      'school_room_action_reason_shape',
      sql`(${t.reason} in ('other-activity','room-behavior','other','switched-off') and (${t.reason} = 'other') = (${t.reasonText} is not null) and (${t.reasonText} is null or char_length(${t.reasonText}) between 1 and 200)) is true`,
    ),
    check(
      'school_room_action_target_shape',
      sql`((${t.kind} = 'remove') = (${t.targetProfileId} is not null) and (${t.targetProfileId} is null) = (${t.targetLabel} is null)) is true`,
    ),
    check(
      'school_room_action_labels_length',
      sql`(char_length(${t.roomLabel}) between 1 and 60 and char_length(${t.actorLabel}) between 1 and 60 and (${t.title} is null or char_length(${t.title}) between 1 and 60) and (${t.targetLabel} is null or char_length(${t.targetLabel}) between 1 and 60)) is true`,
    ),
    index('school_room_action_class_time_idx').on(t.institutionId, t.classId, t.createdAt),
    index('school_room_action_room_idx').on(t.roomId),
  ],
)
