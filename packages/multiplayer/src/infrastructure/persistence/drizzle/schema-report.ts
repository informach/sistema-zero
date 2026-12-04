import type { Sql } from 'postgres'

const hostingTables = [
  'studio_publication_bindings',
  'studio_publication_subject_bindings',
  'studio_hosting_intervals',
  'studio_hosting_projection',
  'hosting_inbox',
  'hosting_outbox',
]

/** Read-only database metadata; no account rows, tokens or connection URLs. */
export async function readMultiplayerSchemaReport(client: Sql) {
  const tables = await client<{ schema: string; name: string; columns: number }[]>`
    select t.table_schema as schema,t.table_name as name,count(c.column_name)::integer as columns
    from information_schema.tables t join information_schema.columns c
      on c.table_schema=t.table_schema and c.table_name=t.table_name
    where t.table_type='BASE TABLE' and (t.table_schema='multiplayer'
      or (t.table_schema='members' and t.table_name in ${client(hostingTables)}))
    group by t.table_schema,t.table_name order by t.table_schema,t.table_name
  `
  const indexes = await client<
    { schema: string; table: string; name: string; definition: string }[]
  >`
    select schemaname as schema,tablename as table,indexname as name,indexdef as definition
    from pg_indexes where schemaname='multiplayer'
      or (schemaname='members' and tablename in ${client(hostingTables)})
    order by schemaname,tablename,indexname
  `
  const constraints = await client<
    { schema: string; table: string; name: string; type: string; definition: string }[]
  >`
    select n.nspname as schema,t.relname as table,c.conname as name,c.contype as type,pg_get_constraintdef(c.oid) as definition
    from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace
    where n.nspname='multiplayer' or (n.nspname='members' and t.relname in ${client(hostingTables)})
    order by n.nspname,t.relname,c.conname
  `
  const triggers = await client<{ table: string; name: string; definition: string }[]>`
    select t.relname as table,g.tgname as name,pg_get_triggerdef(g.oid) as definition
    from pg_trigger g join pg_class t on t.oid=g.tgrelid join pg_namespace n on n.oid=t.relnamespace
    where n.nspname='multiplayer' and not g.tgisinternal order by t.relname,g.tgname
  `
  return {
    formatVersion: 1 as const,
    tables: [...tables],
    indexes: [...indexes],
    constraints: [...constraints],
    triggers: [...triggers],
  }
}
