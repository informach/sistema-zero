import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { creationSubjectGenerations } from './creation-subject-generation.schema'
import { storageOriginKeyColumn } from './storage-origin-key.schema'

/** Inventário aceito antes do PUT: uma única fila por ferramenta, chave exata e sujeito. */
export const learningMoldaObjects = pgSchema('members').table(
  'learning_molda_objects',
  {
    id: uuid('id').primaryKey(),
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    userId: uuid('subject_id').notNull(),
    accountId: uuid('creator_account_snapshot_id').notNull(),
    storageOriginKey: storageOriginKeyColumn(),
    audience: text('audience').$type<'kids' | 'adult'>().notNull(),
    itemId: varchar('item_id', { length: 64 }).notNull(),
    objectKey: varchar('object_key', { length: 1024 }).notNull(),
    notBefore: timestamp('not_before', { withTimezone: true, precision: 6 }).notNull(),
    lockedAt: timestamp('locked_at', { withTimezone: true, precision: 6 }),
    attempts: integer('attempts').notNull().default(0),
  },
  (t) => [
    foreignKey({
      name: 'learning_molda_objects_generation_fk',
      columns: [t.subjectKind, t.userId, t.accountId],
      foreignColumns: [
        creationSubjectGenerations.subjectKind,
        creationSubjectGenerations.subjectId,
        creationSubjectGenerations.creatorAccountSnapshotId,
      ],
    }),
    uniqueIndex('learning_molda_objects_key_uq').on(t.objectKey),
    index('learning_molda_objects_due_idx').on(t.notBefore),
    index('learning_molda_objects_subject_idx').on(t.subjectKind, t.userId),
    check(
      'learning_molda_objects_owner_ck',
      sql`((${t.subjectKind}='adult_account' and ${t.audience}='adult' and ${t.accountId}=${t.userId}) or (${t.subjectKind}='learner_profile' and ${t.audience}='kids')) is true`,
    ),
    check('learning_molda_objects_attempts_ck', sql`${t.attempts}>=0`),
    check(
      'learning_molda_objects_key_ck',
      sql`starts_with(${t.objectKey},concat('subject-creations/v1/',${t.subjectKind},'/creations/',case when ${t.subjectKind}='adult_account' then 'adult/' else '' end,${t.userId}::text,'/molda/',${t.itemId},'/'))`,
    ),
  ],
)
