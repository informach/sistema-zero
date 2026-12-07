import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core'
import { LEARNER_PROFILE_FENCE_SQLSTATE } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import { LEGACY_CREATION_STORE } from '../../src/infrastructure/persistence/drizzle/creation-sql-store'

/**
 * Virada, lote V1: a custom 0291 reescreve `legacy_creation_profile_fence` (0285) só com um bloco
 * novo (o perfil removido não ganha conteúdo V1; soltar a linha passa). Todo o resto tem de ser a
 * 0285 byte a byte, e nenhum gatilho muda. O inventário: as seis tabelas do store V1 têm os dois
 * gatilhos (0219, por comando, e 0285, por linha), então a 0291 não precisa de gatilho novo.
 */
const MIGRATIONS = path.join(
  import.meta.dir,
  '../../src/infrastructure/persistence/drizzle/migrations',
)
/** A custom 0291, gerada com `db:generate --custom` e preenchida com o texto revisado. */
const FENCE_0291 = path.join(MIGRATIONS, '0291_legacy_creation_profile_erasure_fence.sql')
const BLOCK_START = '-- 0291 learner_profile_fence:'
const BLOCK_END = '-- /0291'

function statements(file: string) {
  const text = readFileSync(file, 'utf8')
  expect(text.includes('\r')).toBe(false)
  return text.split('--> statement-breakpoint\n')
}
function fenceText(all: string[], header: string) {
  const found = all.filter((statement) =>
    statement.includes(`${header} members.legacy_creation_profile_fence() RETURNS trigger`),
  )
  expect(found).toHaveLength(1)
  const statement = found[0] as string
  return statement.slice(statement.indexOf(header)).replace(/\n+$/, '\n')
}
/** Tira o bloco novo (do comentário `0291 learner_profile_fence` até `-- /0291`). */
function withoutFenceBlock(text: string) {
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
function blockOf(text: string) {
  return text.slice(text.indexOf(BLOCK_START), text.indexOf(BLOCK_END))
}
const tableName = (table: PgTable) => getTableConfig(table).name

describe('0291: a cerca do perfil removido nos gravadores V1', () => {
  const old = statements(path.join(MIGRATIONS, '0285_school_legacy_creation_fence.sql'))
  const next = statements(FENCE_0291)

  test('só o bloco novo muda: o resto é a 0285 byte a byte', () => {
    const rewritten = fenceText(next, 'CREATE OR REPLACE FUNCTION')
    const stripped = withoutFenceBlock(rewritten)
    expect(stripped.blocks).toBe(1)
    expect(stripped.text).toBe(
      fenceText(old, 'CREATE FUNCTION').replace('CREATE FUNCTION', 'CREATE OR REPLACE FUNCTION'),
    )
    // O bloco vem logo depois da conferência da tabela registrada, antes de qualquer gravação.
    const lines = rewritten.split('\n')
    const start = lines.findIndex((line) => line.includes(BLOCK_START))
    expect(lines[start - 1]).toContain(
      "RAISE EXCEPTION 'Legacy creation relation is not registered'",
    )
  })

  test('o bloco recusa INSERT e UPDATE do perfil cercado com PZ005; soltar a linha passa', () => {
    const block = blockOf(fenceText(next, 'CREATE OR REPLACE FUNCTION'))
    expect(LEARNER_PROFILE_FENCE_SQLSTATE).toBe('PZ005')
    expect(block.split(`ERRCODE = '${LEARNER_PROFILE_FENCE_SQLSTATE}'`)).toHaveLength(3)
    expect(block).toContain("IF TG_OP = 'INSERT' THEN")
    expect(block).toContain(
      "NEW.audience = 'kids' AND members.learner_profile_creations_closed(NEW.user_id)",
    )
    expect(block).toContain(
      "OLD.audience = 'kids' AND members.learner_profile_creations_closed(OLD.user_id)",
    )
    expect(block).toContain(
      'NOT members.legacy_creation_release_only(TG_TABLE_NAME, to_jsonb(OLD), to_jsonb(NEW))',
    )
    // DELETE nunca chega a este gatilho (BEFORE INSERT OR UPDATE) e o bloco não decide sozinho.
    expect(block).not.toContain('DELETE')
    expect(block).not.toContain('RETURN')
    // Sem trava: a 0285 proíbe a trava do perfil depois da trava de quota.
    expect(/FOR (SHARE|UPDATE)|pg_advisory|LOCK /i.test(block)).toBe(false)
  })

  test('a cerca lida: a linha de learner_profile_erasure_fences ou o deleted_at canônico', () => {
    expect(next).toHaveLength(3)
    const closed = next[0] as string
    expect(closed).toContain(
      'CREATE FUNCTION members.learner_profile_creations_closed(profile uuid) RETURNS boolean',
    )
    expect(closed).toContain('LANGUAGE sql VOLATILE SET search_path = pg_catalog')
    expect(closed).toContain(
      'SELECT 1 FROM members.learner_profile_erasure_fences f WHERE f.profile_id = profile',
    )
    expect(closed).toContain('SELECT 1 FROM members.canonical_learner_profiles c')
    expect(closed).toContain('WHERE c.profile_id = profile AND c.deleted_at IS NOT NULL')
    expect(/FOR (SHARE|UPDATE)|pg_advisory|LOCK /i.test(closed)).toBe(false)
  })

  test('soltar a linha: o arrendamento da limpeza, a reserva zerada e a unidade vencida', () => {
    const release = next[1] as string
    expect(release).toContain(
      'CREATE FUNCTION members.legacy_creation_release_only(relation text, old_row jsonb, new_row jsonb) RETURNS boolean',
    )
    expect(release).toContain('LANGUAGE sql IMMUTABLE SET search_path = pg_catalog')
    expect(release).toContain("n.key NOT IN ('locked_at', 'attempts', 'not_before')")
    expect(release).toContain("left(n.key, 8) = 'pending_' AND n.value = 'null'::jsonb")
    expect(release).toContain("relation = 'pinta_causal_units'")
    expect(release).toContain("n.key IN ('intent', 'pages') AND n.value = 'null'::jsonb")
    expect(release).toContain(
      `n.key = 'state' AND n.value IN ('"expired"'::jsonb, '"aborted"'::jsonb)`,
    )
  })

  test('roda na transação do migrador: nenhum gatilho, tabela ou trava muda', () => {
    const all = next.join('')
    for (const forbidden of [
      /CREATE\s+TRIGGER/i,
      /DROP\s/i,
      /ALTER\s+TABLE/i,
      /LOCK\s+TABLE/i,
      /CONCURRENTLY/i,
      /COMMIT|BEGIN\s*;/i,
    ])
      expect({ forbidden: String(forbidden), found: forbidden.test(all) }).toEqual({
        forbidden: String(forbidden),
        found: false,
      })
  })
})

describe('inventário: as tabelas V1 que um perfil grava e os gatilhos delas', () => {
  const v1 = Object.values(LEGACY_CREATION_STORE.tables).map(tableName).sort()

  test('o store V1 são as seis tabelas registradas na função da 0285', () => {
    expect(v1).toEqual(
      [
        'creation_inventory_floors',
        'creations',
        'pinta_causal_objects',
        'pinta_causal_units',
        'studio_sealed_heads',
        'studio_sealed_objects',
      ].sort(),
    )
    const fence = fenceText(
      statements(path.join(MIGRATIONS, '0285_school_legacy_creation_fence.sql')),
      'CREATE FUNCTION',
    )
    const registered = /TG_TABLE_NAME NOT IN \(\n {4}([^\n]+)\n/.exec(fence)?.[1] ?? ''
    expect(
      registered
        .split(',')
        .map((name) => name.replaceAll("'", '').trim())
        .sort(),
    ).toEqual(v1)
  })

  test('cada uma tem o gatilho por linha da 0285 e o gatilho por comando da 0219', () => {
    const fenced = statements(path.join(MIGRATIONS, '0285_school_legacy_creation_fence.sql'))
      .map((statement) =>
        /CREATE TRIGGER legacy_creation_profile_fence BEFORE INSERT OR UPDATE ON members\.([a-z_]+)\nFOR EACH ROW EXECUTE FUNCTION members\.legacy_creation_profile_fence\(\);/.exec(
          statement,
        ),
      )
      .flatMap((match) => (match?.[1] ? [match[1]] : []))
      .sort()
    expect(fenced).toEqual(v1)
    const guarded = statements(path.join(MIGRATIONS, '0219_creation_source_guards.sql'))
      .map((statement) =>
        /BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE\nON members\.([a-z_]+) FOR EACH STATEMENT EXECUTE FUNCTION members\.guard_legacy_creation_source\(\);/.exec(
          statement,
        ),
      )
      .flatMap((match) => (match?.[1] ? [match[1]] : []))
      .sort()
    expect(guarded).toEqual(v1)
  })
})
