/** Sparse adapter fixtures use the actual generated DDL for these independent tables.
 * Full migration/upgrade tests still replay the entire journal, including all foreign keys. */
export async function studioMigrationTableStatements(tables: readonly string[]) {
  // A tabela nasce na 0135; a Jornada única acrescenta o dono qualificado e o CHECK dos dois tipos
  // (0241 e 0244) e a chave com o tipo (0253 e 0265, J2b-1 e J2b-2; a 0265 era a 0255 antes da
  // junção com a staging remota). Em ordem, filtradas pelas tabelas pedidas.
  const sources = await Promise.all(
    [
      '0135_freezing_madripoor.sql',
      '0241_lesson_fact_subject_kind_expand.sql',
      '0244_lesson_fact_subject_kind_checks.sql',
      '0253_lesson_fact_subject_keys.sql',
      '0265_lesson_fact_subject_contract.sql',
    ].map((file) =>
      Bun.file(
        new URL(`../../src/infrastructure/persistence/drizzle/migrations/${file}`, import.meta.url),
      ).text(),
    ),
  )
  const source = sources.join('\n--> statement-breakpoint\n')
  const statements = source
    .split('--> statement-breakpoint')
    .filter((statement) =>
      tables.some((table) => {
        if (!/^[a-z_]+$/.test(table)) throw new Error('Invalid fixture table')
        const target = `"members"."${table}"`
        const sql = statement.trim()
        return (
          sql.startsWith(`CREATE TABLE ${target} `) ||
          sql.startsWith(`ALTER TABLE ${target} `) ||
          (/^CREATE (?:UNIQUE )?INDEX /.test(sql) && sql.includes(` ON ${target} `)) ||
          // O contrato da J2b-2 (0265) tira índices; o DROP cita só o índice, com o prefixo da tabela.
          sql.startsWith(`DROP INDEX "members"."${table}_`)
        )
      }),
    )
    // A 0244 troca índices (DROP + CREATE com o mesmo nome); o DROP não cita a tabela.
    .map((statement) => {
      const index = /^CREATE (?:UNIQUE )?INDEX "([a-z0-9_]+)"/.exec(statement.trim())?.[1]
      return index ? `DROP INDEX IF EXISTS "members"."${index}";\n${statement.trim()}` : statement
    })
  for (const table of tables)
    if (
      !statements.some((statement) =>
        statement.trim().startsWith(`CREATE TABLE "members"."${table}" `),
      )
    )
      throw new Error(`Generated table migration is missing: ${table}`)
  return statements
}
