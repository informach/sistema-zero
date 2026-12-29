import { describe, expect, it } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Revisão final da Escola: CHECK novo em tabela que já existe, dentro da migration transacional do
 * preDeploy, trava a tabela inteira (ACCESS EXCLUSIVE) enquanto confere todas as linhas. Em tabela
 * quente (`reactions`, `read_state`) isso para o Hub. A regra: `ADD CONSTRAINT ... CHECK` em tabela
 * existente leva `NOT VALID` (sem varrer), e uma migration seguinte faz `VALIDATE CONSTRAINT` (que
 * trava só SHARE UPDATE EXCLUSIVE: leituras e escritas seguem) com `lock_timeout`.
 *
 * Até a 0033 é histórico publicado; a regra vale da 0034 em diante.
 */
const MIGRATIONS_DIR = fileURLToPath(
  new URL('../../src/infrastructure/persistence/drizzle/migrations/', import.meta.url),
)
const HISTORICAL_CUTOFF = 33
const IDENTIFIER = '(?:"[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)'
const QUALIFIED = `(?:${IDENTIFIER}\\.)?${IDENTIFIER}`

function bare(identifier: string): string {
  return (identifier.split('.').at(-1) ?? identifier).replace(/^"|"$/g, '').toLowerCase()
}

function statements(sql: string): string[] {
  return sql
    .split('--> statement-breakpoint')
    .map((statement) => statement.trim())
    .filter(Boolean)
}

/** As CHECKs novas em tabelas que o arquivo não criou e que varrem a tabela (sem `NOT VALID`). */
export function blockingChecks(sql: string): string[] {
  const created = new Set<string>()
  for (const match of sql.matchAll(
    new RegExp(`\\bCREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(${QUALIFIED})`, 'gi'),
  ))
    if (match[1]) created.add(bare(match[1]))
  const blocking: string[] = []
  const check = new RegExp(
    `^ALTER\\s+TABLE\\s+(?:ONLY\\s+)?(${QUALIFIED})\\s+ADD\\s+CONSTRAINT\\s+(${IDENTIFIER})\\s+CHECK\\b`,
    'i',
  )
  for (const statement of statements(sql)) {
    const match = statement.match(check)
    if (!match?.[1] || !match[2] || created.has(bare(match[1]))) continue
    if (!/\bNOT\s+VALID\s*;?\s*$/i.test(statement)) blocking.push(bare(match[2]))
  }
  return blocking
}

function migrationFiles(): { file: string; number: number; sql: string }[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter((name) => /^\d{4}_.+\.sql$/.test(name))
    .map((file) => ({
      file,
      number: Number(file.slice(0, 4)),
      sql: readFileSync(join(MIGRATIONS_DIR, file), 'utf8'),
    }))
    .sort((a, b) => a.number - b.number)
}

describe('segurança das CHECKs nas migrations do Hub', () => {
  it('detecta a CHECK que varre uma tabela existente e aceita a NOT VALID e a de tabela nova', () => {
    expect(
      blockingChecks('ALTER TABLE "hub"."reactions" ADD CONSTRAINT "x_ck" CHECK (true);'),
    ).toEqual(['x_ck'])
    expect(
      blockingChecks('ALTER TABLE "hub"."reactions" ADD CONSTRAINT "x_ck" CHECK (true) NOT VALID;'),
    ).toEqual([])
    expect(
      blockingChecks(
        'CREATE TABLE "hub"."novas" ("id" uuid);--> statement-breakpoint\nALTER TABLE "hub"."novas" ADD CONSTRAINT "y_ck" CHECK (true);',
      ),
    ).toEqual([])
  })

  it('nenhuma migration nova varre uma tabela existente com CHECK', () => {
    const violations = migrationFiles()
      .filter(({ number }) => number > HISTORICAL_CUTOFF)
      .flatMap(({ file, sql }) => blockingChecks(sql).map((name) => `${file}: ${name}`))
    expect(violations).toEqual([])
  })

  it('toda CHECK NOT VALID é validada depois, com lock_timeout', () => {
    const files = migrationFiles().filter(({ number }) => number > HISTORICAL_CUTOFF)
    const pending = files.flatMap(({ number, sql }) =>
      [
        ...sql.matchAll(
          new RegExp(`ADD\\s+CONSTRAINT\\s+(${IDENTIFIER})\\s+CHECK\\b[^;]*\\bNOT\\s+VALID`, 'gi'),
        ),
      ].map((match) => ({ number, name: bare(match[1] ?? '') })),
    )
    expect(pending.length).toBeGreaterThan(0)
    const unvalidated = pending.filter(
      ({ number, name }) =>
        !files.some(
          (later) =>
            later.number > number &&
            /\bSET\s+LOCAL\s+lock_timeout\b/i.test(later.sql) &&
            new RegExp(`VALIDATE\\s+CONSTRAINT\\s+"?${name}"?`, 'i').test(later.sql),
        ),
    )
    expect(unvalidated).toEqual([])
  })
})
