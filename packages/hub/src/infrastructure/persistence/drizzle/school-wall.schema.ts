import {
  SCHOOL_WALL_LIVE_STATUSES,
  SCHOOL_WALL_POST_STATUSES,
  SCHOOL_WALL_REASON_MAX,
  SCHOOL_WALL_TITLE_MAX,
  type SchoolStaffRole,
  type SchoolWallPostStatus,
} from '@sistemazero/core/institutions'
import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

const hub = pgSchema('hub')

/** Os literais SQL de um vocabulário do core (só letras e sublinhado: nada a escapar). */
function literals(values: readonly string[]) {
  return sql.raw(values.map((value) => `'${value}'`).join(', '))
}

/**
 * C4 (Sistema Zero Escola, S03): o envio de um jogo ao mural da escola e a decisão da equipe da
 * escola. Sem FK para fora do schema: a escola, o perfil, a turma, a aula e o bloco são ids do
 * serviço das escolas e do Members, e a autoridade de agora (quem pode ver ou decidir) vem do
 * serviço das escolas em cada pedido, nunca desta tabela.
 *
 * - Um envio vivo (`esperando` ou `aprovado`) por jogo (escola, perfil, bloco): mandar uma versão
 *   nova marca o anterior `substituido` na mesma transação.
 * - A aprovação prende `source_revision` e `source_fingerprint` (a revisão confirmada e a impressão
 *   do objeto canônico do rascunho da aula). A decisão só vale com o mesmo par.
 * - `decided_*` existem em toda situação decidida e nunca no envio esperando; o substituído e o
 *   cancelado guardam a decisão que havia.
 */
export const schoolWallPosts = hub.table(
  'school_wall_posts',
  {
    id: uuid('id').primaryKey(),
    institutionId: uuid('institution_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    classId: uuid('class_id').notNull(),
    lessonId: uuid('lesson_id').notNull(),
    blockId: uuid('block_id').notNull(),
    sourceRevision: integer('source_revision').notNull(),
    sourceFingerprint: varchar('source_fingerprint', { length: 70 }).notNull(),
    title: varchar('title', { length: SCHOOL_WALL_TITLE_MAX }).notNull(),
    status: text('status').$type<SchoolWallPostStatus>().notNull(),
    reason: varchar('reason', { length: SCHOOL_WALL_REASON_MAX }),
    requestId: uuid('request_id').notNull(),
    decidedByAccountId: uuid('decided_by_account_id'),
    decidedRole: text('decided_role').$type<SchoolStaffRole>(),
    decidedAt: timestamp('decided_at', { withTimezone: true, precision: 6 }),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 6 }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    uniqueIndex('school_wall_posts_request_uq').on(t.institutionId, t.profileId, t.requestId),
    uniqueIndex('school_wall_posts_live_uq')
      .on(t.institutionId, t.profileId, t.blockId)
      .where(sql`${t.status} in (${literals(SCHOOL_WALL_LIVE_STATUSES)})`),
    index('school_wall_posts_wall_idx').on(t.institutionId, t.status, t.createdAt, t.id),
    index('school_wall_posts_author_idx').on(t.institutionId, t.profileId),
    check(
      'school_wall_posts_status_ck',
      sql`${t.status} in (${literals(SCHOOL_WALL_POST_STATUSES)})`,
    ),
    check('school_wall_posts_revision_ck', sql`${t.sourceRevision} > 0`),
    check('school_wall_posts_fingerprint_ck', sql`${t.sourceFingerprint} ~ '^v[12]:[a-f0-9]{64}$'`),
    check(
      'school_wall_posts_title_ck',
      sql`char_length(${t.title}) between 1 and ${sql.raw(String(SCHOOL_WALL_TITLE_MAX))}`,
    ),
    // Decidido tem quem e quando; esperando não tem. Substituído e cancelado guardam o que havia.
    check(
      'school_wall_posts_decision_ck',
      sql`(${t.status} not in ('aprovado', 'recusado', 'retirado') or (${t.decidedAt} is not null and ${t.decidedByAccountId} is not null and ${t.decidedRole} is not null)) and (${t.status} <> 'esperando' or (${t.decidedAt} is null and ${t.decidedByAccountId} is null and ${t.decidedRole} is null))`,
    ),
    check(
      'school_wall_posts_role_ck',
      sql`${t.decidedRole} is null or ${t.decidedRole} in ('gestao', 'coordenacao', 'professor')`,
    ),
    check(
      'school_wall_posts_reason_ck',
      sql`${t.reason} is null or (${t.status} in ('recusado', 'retirado') and char_length(${t.reason}) between 1 and ${sql.raw(String(SCHOOL_WALL_REASON_MAX))})`,
    ),
  ],
)

export type SchoolWallPostRow = typeof schoolWallPosts.$inferSelect
