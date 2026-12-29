import { z } from 'zod'
import type { PgClient } from '../src/infrastructure/persistence/drizzle/db'
import { HistoricalSchemaFactsSchema } from './journal-historical-lineage'

const metadata = z
  .array(
    z.strictObject({
      readOnly: z.literal(true),
      journalPresent: z.boolean(),
      lessonStructuresPresent: z.boolean(),
      moldaEnumsPresent: z.boolean(),
    }),
  )
  .length(1)
const applications = z.array(
  z.strictObject({
    hash: z.string().regex(/^[a-f0-9]{64}$/),
    createdAt: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().nonnegative()),
  }),
)

/** Journal and schema facts share the same metadata-only readonly snapshot. */
export async function readMemberJournalSnapshot(sql: PgClient) {
  return sql.begin(async (tx) => {
    await tx`set transaction isolation level repeatable read read only`
    await tx`set local statement_timeout = '8s'`
    const [facts] = metadata.parse(
      await tx`
      select current_setting('transaction_read_only') = 'on' as "readOnly",
        to_regclass('drizzle.members_migrations') is not null as "journalPresent",
        (select count(*) = 2 from pg_catalog.pg_enum e
          join pg_catalog.pg_type t on t.oid=e.enumtypid
          join pg_catalog.pg_namespace n on n.oid=t.typnamespace
          where n.nspname='members' and (
            (t.typname='creation_tool' and e.enumlabel='lesson-molda') or
            (t.typname='lesson_block_kind' and e.enumlabel='molda')
          )) as "moldaEnumsPresent",
        exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
          where n.nspname='members' and c.relname='lesson_structures' and c.relkind in ('r','p')) as "lessonStructuresPresent"`,
    )
    if (!facts) throw new Error('MEMBERS_JOURNAL_METADATA_UNAVAILABLE')
    const applied = facts.journalPresent
      ? applications.parse(
          await tx`
      select hash, created_at::text as "createdAt" from drizzle.members_migrations`,
        )
      : []
    const columns = await tx`
      select c.relname as "tableName", a.attname as "columnName",
        case when a.attnotnull then 'NO' else 'YES' end as nullable,
        case t.typname when 'varchar' then 'character varying' when 'bool' then 'boolean'
          else pg_catalog.format_type(a.atttypid,a.atttypmod) end as "dataType",
        case when t.typname='varchar' and a.atttypmod>=4 then a.atttypmod-4 else null end as "maximumLength",
        pg_catalog.pg_get_expr(d.adbin,d.adrelid) as "defaultExpression"
      from pg_catalog.pg_attribute a
      join pg_catalog.pg_class c on c.oid=a.attrelid
      join pg_catalog.pg_namespace n on n.oid=c.relnamespace
      join pg_catalog.pg_type t on t.oid=a.atttypid
      left join pg_catalog.pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
      where n.nspname='members' and c.relkind in ('r','p') and a.attnum>0 and not a.attisdropped and (
        (c.relname='lesson_blocks' and a.attname='content_revision') or
        (c.relname='lesson_structures' and a.attname='support_block_ids') or
        (c.relname='lesson_attachments' and a.attname='zappy_student_notebook'))
      order by c.relname,a.attname`
    return {
      applied,
      schema: HistoricalSchemaFactsSchema.parse({
        lessonStructuresPresent: facts.lessonStructuresPresent,
        moldaEnumsPresent: facts.moldaEnumsPresent,
        columns,
      }),
    }
  })
}
