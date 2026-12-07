import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core'
import { LEGACY_CREATION_ERASURE_SCOPES } from '../../src/domain/creations/creation-subject-erasure'
import { LEGACY_CREATION_STORE } from '../../src/infrastructure/persistence/drizzle/creation-sql-store'
import { legacyCreationErasureIntents } from '../../src/infrastructure/persistence/drizzle/creation-subject-erasure.schema'
import { LEGACY_CREATION_ERASURE_MAX_USERS } from '../../src/infrastructure/persistence/drizzle/legacy-creation-erasure'

/**
 * Virada, lote V2: a custom `legacy_creation_erasure_guard` reescreve `guard_legacy_creation_source`
 * (0219) só com um bloco novo (fora do `legacy`, o DELETE de uma transação com intenção passa) e põe
 * um gatilho por linha nas seis tabelas V1, que só aceita a linha que a intenção cobre. Todo o resto
 * da função tem de ser a 0219 byte a byte: a mesma trava, o mesmo FOR SHARE, o PZ003 do INSERT, do
 * UPDATE, do TRUNCATE e do DELETE sem intenção.
 */
const MIGRATIONS = path.join(
  import.meta.dir,
  '../../src/infrastructure/persistence/drizzle/migrations',
)
/** O texto revisado; vai para a custom gerada por `db:generate --custom`. */
const GUARD = path.join(import.meta.dir, '../../drizzle-pending/legacy_creation_erasure_guard.sql')
/** O SQL esperado da gerada (o drizzle-kit produz o arquivo do journal a partir do esquema). */
const INTENTS = path.join(
  import.meta.dir,
  '../../drizzle-pending/legacy_creation_erasure_intents.sql',
)
const BLOCK_START = '-- legacy_creation_erasure_guard:'
const BLOCK_END = '-- /legacy_creation_erasure_guard'
const ROW_TRIGGER = 'legacy_creation_erasure_guard'

function statements(file: string) {
  const text = readFileSync(file, 'utf8')
  expect(text.includes('\r')).toBe(false)
  return text.split('--> statement-breakpoint\n')
}
function functionText(all: string[], header: string, name: string) {
  const found = all.filter((statement) => statement.includes(`${header} members.${name}(`))
  expect(found).toHaveLength(1)
  const statement = found[0] as string
  return statement.slice(statement.indexOf(header)).replace(/\n+$/, '\n')
}
/** Tira o bloco novo (do comentário de abertura até o de fechamento). */
function withoutBlock(text: string) {
  const kept: string[] = []
  let inside = false,
    blocks = 0
  for (const line of text.split('\n')) {
    if (line.includes(BLOCK_START)) {
      expect(inside).toBe(false)
      inside = true
      blocks += 1
      continue
    }
    if (inside) {
      if (line.trim() === BLOCK_END) inside = false
      continue
    }
    kept.push(line)
  }
  expect(inside).toBe(false)
  return { text: kept.join('\n'), blocks }
}
const tableName = (table: PgTable) => getTableConfig(table).name
const V1 = Object.values(LEGACY_CREATION_STORE.tables).map(tableName).sort()

describe('a 0219 ganha só a passagem do DELETE com intenção', () => {
  const old = statements(path.join(MIGRATIONS, '0219_creation_source_guards.sql'))
  const next = statements(GUARD)
  const rewritten = functionText(next, 'CREATE OR REPLACE FUNCTION', 'guard_legacy_creation_source')

  test('o resto da função é a 0219 byte a byte', () => {
    const stripped = withoutBlock(rewritten)
    expect(stripped.blocks).toBe(1)
    expect(stripped.text).toBe(
      functionText(old, 'CREATE FUNCTION', 'guard_legacy_creation_source').replace(
        'CREATE FUNCTION',
        'CREATE OR REPLACE FUNCTION',
      ),
    )
    // O bloco vem depois da trava, do FOR SHARE e do PZ004, antes da recusa PZ003.
    const lines = rewritten.split('\n')
    const start = lines.findIndex((line) => line.includes(BLOCK_START))
    expect(lines[start - 1]?.trim()).toBe('END IF;')
    expect(lines[start - 2]).toContain("ERRCODE = 'PZ004'")
    expect(lines.findIndex((line) => line.includes("ERRCODE = 'PZ003'"))).toBeGreaterThan(start)
  })

  test('o bloco só deixa passar o DELETE fora do legacy com intenção; não trava nem recusa', () => {
    const block = rewritten.slice(rewritten.indexOf(BLOCK_START), rewritten.indexOf(BLOCK_END))
    expect(block).toContain("IF TG_OP = 'DELETE' AND current_mode IS DISTINCT FROM 'legacy'")
    expect(block).toContain('AND members.legacy_creation_erasure_open() THEN')
    expect(block).toContain('RETURN NULL;')
    for (const forbidden of ['INSERT', 'UPDATE', 'TRUNCATE', 'RAISE', 'pg_advisory', 'FOR SHARE'])
      expect({ forbidden, found: block.includes(forbidden) }).toEqual({ forbidden, found: false })
  })

  test('a intenção da transação: a da purga ou a do apagamento de um sujeito, pela txid', () => {
    const open = functionText(next, 'CREATE FUNCTION', 'legacy_creation_erasure_open')
    expect(open).toContain('LANGUAGE sql VOLATILE SET search_path = pg_catalog')
    expect(open).toContain('SELECT 1 FROM members.legacy_creation_erasure_intents i')
    expect(open).toContain('SELECT 1 FROM members.creation_subject_erasures e')
    expect(open.split('= pg_current_xact_id()::text')).toHaveLength(3)
  })
})

describe('cada linha apagada tem de ser coberta pela intenção', () => {
  const next = statements(GUARD)

  test('a cobertura: o sujeito apagado (a mesma régua de público da 0290) ou a conta purgada', () => {
    const covers = functionText(next, 'CREATE FUNCTION', 'legacy_creation_erasure_covers')
    expect(covers).toContain(
      'legacy_creation_erasure_covers(owner uuid, origin uuid, physical_audience text)',
    )
    expect(covers).toContain(
      "WHERE i.transaction_id = pg_current_xact_id()::text AND i.scope = 'account_purge'",
    )
    expect(covers).toContain('AND (i.account_id = origin OR owner = ANY (i.user_ids))')
    expect(covers).toContain(
      "members.creation_subject_erasure_open(\n    CASE WHEN physical_audience = 'adult' THEN 'adult_account' ELSE 'learner_profile' END, owner)",
    )
    // A mesma régua das cercas da 0290 para a linha V1.
    const fences = readFileSync(
      path.join(MIGRATIONS, '0290_creation_subject_erasure_fences.sql'),
      'utf8',
    )
    expect(fences).toContain(
      "CASE WHEN OLD.audience = 'adult' THEN 'adult_account' ELSE 'learner_profile' END, OLD.user_id",
    )
    expect([...LEGACY_CREATION_ERASURE_SCOPES]).toEqual(['account_purge'])
  })

  test('o gatilho por linha: nada no legacy; fora dele, só a linha coberta; o resto PZ003', () => {
    const guard = functionText(next, 'CREATE FUNCTION', 'legacy_creation_erasure_row_guard')
    const registered = /TG_TABLE_NAME NOT IN \(\n {4}([^\n]+)\n/.exec(guard)?.[1] ?? ''
    expect(
      registered
        .split(',')
        .map((name) => name.replaceAll("'", '').trim())
        .sort(),
    ).toEqual(V1)
    expect(guard).toContain("IF TG_OP <> 'DELETE' OR TG_LEVEL <> 'ROW'")
    expect(guard).toContain("WHERE id = 'creations' FOR SHARE;")
    expect(guard).toContain("IF current_mode = 'legacy' THEN RETURN OLD; END IF;")
    expect(guard).toContain(
      'IF members.legacy_creation_erasure_covers(OLD.user_id, OLD.account_id, OLD.audience) THEN',
    )
    expect(guard).toContain(
      "RAISE EXCEPTION USING ERRCODE = 'PZ003', MESSAGE = 'Legacy creation source paused';",
    )
    expect(guard).not.toContain('pg_advisory')
  })

  test('as seis tabelas V1 ganham o gatilho por linha, BEFORE DELETE', () => {
    const created = next
      .map((statement) =>
        new RegExp(
          `^CREATE TRIGGER ${ROW_TRIGGER} BEFORE DELETE ON members\\.([a-z_]+)\\nFOR EACH ROW EXECUTE FUNCTION members\\.legacy_creation_erasure_row_guard\\(\\);\\n$`,
        ).exec(statement),
      )
      .flatMap((match) => (match?.[1] ? [match[1]] : []))
      .sort()
    expect(created).toEqual(V1)
  })

  test('o nome vem antes de todo gatilho por linha de DELETE das mesmas tabelas (ordem alfabética)', () => {
    const others: string[] = []
    for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql'))) {
      const text = readFileSync(path.join(MIGRATIONS, file), 'utf8')
      for (const match of text.matchAll(
        /CREATE TRIGGER ([a-z_]+) BEFORE ([A-Z ]+) ON members\.([a-z_]+)\s+FOR EACH ROW/g,
      ))
        if (
          match[2]?.includes('DELETE') &&
          V1.includes(match[3] as string) &&
          match[1] !== ROW_TRIGGER
        )
          others.push(match[1] as string)
    }
    // As cercas de permanência por linha: grafo e paleta do Pinta e Estúdio selado.
    expect(others.length).toBeGreaterThanOrEqual(5)
    for (const name of others)
      expect({ name, after: name > ROW_TRIGGER }).toEqual({ name, after: true })
  })

  test('roda na transação do migrador: trava sem esperar primeiro, sem DROP, ALTER nem COMMIT', () => {
    expect(next[0]).toContain(
      'LOCK TABLE members.creations, members.creation_inventory_floors, members.studio_sealed_heads,',
    )
    expect(next[0]).toContain('IN SHARE ROW EXCLUSIVE MODE NOWAIT;')
    const body = next.join('')
    for (const forbidden of [/DROP\s/i, /ALTER\s+TABLE/i, /CONCURRENTLY/i, /COMMIT|BEGIN\s*;/i])
      expect({ forbidden: String(forbidden), found: forbidden.test(body) }).toEqual({
        forbidden: String(forbidden),
        found: false,
      })
    // Nenhuma outra função da fonte, das cercas ou do perfil muda.
    expect(body.match(/CREATE (OR REPLACE )?FUNCTION members\.([a-z_]+)/g)).toEqual([
      'CREATE FUNCTION members.legacy_creation_erasure_open',
      'CREATE FUNCTION members.legacy_creation_erasure_covers',
      'CREATE OR REPLACE FUNCTION members.guard_legacy_creation_source',
      'CREATE FUNCTION members.legacy_creation_erasure_row_guard',
    ])
  })
})

describe('a tabela da intenção (migration gerada)', () => {
  test('o esquema Drizzle e o SQL esperado concordam', () => {
    const config = getTableConfig(legacyCreationErasureIntents)
    expect(config.schema).toBe('members')
    expect(config.name).toBe('legacy_creation_erasure_intents')
    expect(config.columns.map((column) => column.name).sort()).toEqual(
      [
        'account_id',
        'created_at',
        'operation_id',
        'scope',
        'transaction_id',
        'updated_at',
        'user_ids',
      ].sort(),
    )
    expect(config.checks.map((check) => check.name)).toEqual([
      'legacy_creation_erasure_intents_scope_ck',
    ])
    expect(config.indexes.map((index) => index.config.name)).toEqual([
      'legacy_creation_erasure_intents_transaction_idx',
    ])
    const expected = readFileSync(INTENTS, 'utf8')
    expect(expected).toContain('CREATE TABLE "members"."legacy_creation_erasure_intents" (')
    expect(expected).toContain('"user_ids" uuid[] NOT NULL,')
    expect(expected).toContain('"transaction_id" text DEFAULT pg_current_xact_id()::text NOT NULL,')
    expect(expected).toContain(
      `cardinality("members"."legacy_creation_erasure_intents"."user_ids") between 1 and ${LEGACY_CREATION_ERASURE_MAX_USERS}`,
    )
    expect(expected).toContain(
      'CREATE INDEX "legacy_creation_erasure_intents_transaction_idx" ON "members"."legacy_creation_erasure_intents" USING btree ("transaction_id");',
    )
  })
})
