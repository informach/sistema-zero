import type {
  ContentRole,
  ContentRoleTarget,
  EditorialKind,
  EditorialStage,
  EditorialTargetKind,
} from '@sistemazero/core/editorial'
import { sql } from 'drizzle-orm'
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

/**
 * A esteira de publicação (melhoria do admin, Lote 8). Um item é um registro leve da pauta até a
 * publicação; ele aponta para o conteúdo real e não copia nada dele.
 */
export const editorialItems = pgSchema('members').table(
  'editorial_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind').$type<EditorialKind>().notNull(),
    title: text('title').notNull(),
    stage: text('stage').$type<EditorialStage>().notNull().default('pauta'),
    audience: text('audience').$type<'kids' | 'adult'>(),
    targetKind: text('target_kind').$type<EditorialTargetKind>(),
    targetId: uuid('target_id'),
    targetParentId: uuid('target_parent_id'),
    authorUserId: uuid('author_user_id'),
    authorName: text('author_name'),
    reviewerUserId: uuid('reviewer_user_id'),
    reviewerName: text('reviewer_name'),
    dueOn: date('due_on', { mode: 'string' }),
    origin: text('origin'),
    notes: text('notes'),
    createdByUserId: uuid('created_by_user_id').notNull(),
    createdByName: text('created_by_name').notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'editorial_items_kind_check',
      sql`${t.kind} in ('curso','aula','biblioteca','atividade','explicacao','correcao')`,
    ),
    check(
      'editorial_items_stage_check',
      sql`${t.stage} in ('pauta','autoria_revisao','producao','qualificacao','publicado')`,
    ),
    check(
      'editorial_items_audience_check',
      sql`${t.audience} is null or ${t.audience} in ('kids','adult')`,
    ),
    check(
      'editorial_items_target_check',
      sql`(${t.targetKind} is null and ${t.targetId} is null and ${t.targetParentId} is null) or (${t.targetKind} in ('course','library') and ${t.targetId} is not null and ${t.targetParentId} is null) or (${t.targetKind} in ('lesson','activity') and ${t.targetId} is not null and ${t.targetParentId} is not null)`,
    ),
    check(
      'editorial_items_people_check',
      sql`(${t.authorUserId} is null) = (${t.authorName} is null) and (${t.reviewerUserId} is null) = (${t.reviewerName} is null)`,
    ),
    check(
      'editorial_items_published_check',
      sql`(${t.stage} = 'publicado') = (${t.publishedAt} is not null)`,
    ),
    check('editorial_items_version_check', sql`${t.version} >= 1`),
    check('editorial_items_title_check', sql`char_length(${t.title}) between 3 and 200`),
    index('editorial_items_open_target_idx')
      .on(t.targetKind, t.targetId)
      .where(sql`${t.stage} <> 'publicado'`),
    index('editorial_items_stage_idx').on(t.stage, t.updatedAt),
  ],
)

/** Cada conferência da lista de qualificação marcada: quem, quando e a nota. */
export const editorialChecks = pgSchema('members').table(
  'editorial_checks',
  {
    itemId: uuid('item_id').notNull(),
    checkKey: text('check_key').notNull(),
    doneByUserId: uuid('done_by_user_id').notNull(),
    doneByName: text('done_by_name').notNull(),
    doneAt: timestamp('done_at', { withTimezone: true }).notNull().defaultNow(),
    note: text('note'),
  },
  (t) => [
    primaryKey({ columns: [t.itemId, t.checkKey] }),
    foreignKey({
      name: 'editorial_checks_item_fk',
      columns: [t.itemId],
      foreignColumns: [editorialItems.id],
    }).onDelete('cascade'),
    check('editorial_checks_key_check', sql`${t.checkKey} ~ '^[a-z_]{1,40}$'`),
  ],
)

/** Quem faz e quem revisa cada curso, trilha ou biblioteca (base do papel Professor). */
export const contentRoles = pgSchema('members').table(
  'content_roles',
  {
    targetKind: text('target_kind').$type<ContentRoleTarget>().notNull(),
    targetId: uuid('target_id').notNull(),
    userId: uuid('user_id').notNull(),
    userName: text('user_name').notNull(),
    role: text('role').$type<ContentRole>().notNull(),
    assignedByUserId: uuid('assigned_by_user_id').notNull(),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.targetKind, t.targetId, t.userId, t.role] }),
    check('content_roles_target_check', sql`${t.targetKind} in ('course','track','library')`),
    check('content_roles_role_check', sql`${t.role} in ('autor','revisor')`),
    index('content_roles_user_idx').on(t.userId, t.targetKind),
  ],
)
