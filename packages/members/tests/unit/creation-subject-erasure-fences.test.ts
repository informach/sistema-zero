import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { getTableConfig } from 'drizzle-orm/pg-core'
import {
  CREATION_SUBJECT_ERASURE_PREFIX_SHAPES,
  creationSubjectErasures,
  learnerProfileErasureFences,
} from '../../src/infrastructure/persistence/drizzle/creation-subject-erasure.schema'
import * as schema from '../../src/infrastructure/persistence/drizzle/schema'

/**
 * Virada, peça 1: a custom 0290 reescreve as cinco cercas de permanência só com um bloco novo cada
 * (o DELETE do sujeito cujo apagamento a transação gravou). Todo o resto tem de ser a 0220 byte a
 * byte, e nenhum gatilho muda.
 */
const MIGRATIONS = path.join(
  import.meta.dir,
  '../../src/infrastructure/persistence/drizzle/migrations',
)
/** O texto preparado da 0290 (vai para a migration gerada com `--custom` depois do portão). */
const FENCES_0290 = path.join(import.meta.dir, '../../drizzle-pending/0290.sql')
const FENCES = [
  'pinta_graph_individual_write',
  'pinta_palette_write_fence',
  'pinta_palette_generation_fence',
  'studio_sealed_creation_fence',
  'studio_sealed_head_fence',
] as const

function statements(file: string) {
  const text = readFileSync(file, 'utf8')
  expect(text.includes('\r')).toBe(false)
  return text.split('--> statement-breakpoint\n')
}
function functionText(all: string[], name: string) {
  const found = all.filter((statement) =>
    statement.includes(`CREATE OR REPLACE FUNCTION members.${name}() RETURNS trigger`),
  )
  expect({ name, count: found.length }).toEqual({ name, count: 1 })
  const statement = found[0] as string
  return statement.slice(statement.indexOf('CREATE OR REPLACE FUNCTION')).replace(/\n+$/, '\n')
}
/** Tira os blocos novos (do comentário `0290 creation_subject_erasures` até `-- /0290`). */
function withoutErasureBlocks(text: string) {
  const lines = text.split('\n')
  const kept: string[] = []
  let inside = false,
    blocks = 0
  for (const line of lines) {
    if (line.includes('-- 0290 creation_subject_erasures:')) {
      expect(inside).toBe(false)
      inside = true
      blocks += 1
      continue
    }
    if (inside) {
      if (line.endsWith('-- /0290')) inside = false
      continue
    }
    kept.push(line)
  }
  expect(inside).toBe(false)
  return { text: kept.join('\n'), blocks }
}

describe('0290: cercas de permanência com o apagamento do sujeito', () => {
  const old = statements(path.join(MIGRATIONS, '0220_creation_protocol_subject_guards.sql'))
  const next = statements(FENCES_0290)

  test.each(FENCES)('%s: só o bloco novo muda, o resto é a 0220 byte a byte', (name) => {
    const rewritten = functionText(next, name)
    const stripped = withoutErasureBlocks(rewritten)
    expect(stripped.blocks).toBe(1)
    expect(stripped.text).toBe(functionText(old, name))
    // O bloco só aceita DELETE e só pela autorização da mesma transação.
    const block = rewritten.slice(
      rewritten.indexOf('-- 0290 creation_subject_erasures:'),
      rewritten.indexOf('-- /0290'),
    )
    expect(block).toContain("IF TG_OP = 'DELETE' THEN")
    expect(block).toContain('members.creation_subject_erasure_open(')
    expect(block).toContain('RETURN OLD;')
    expect(block).not.toContain('RETURN NEW')
  })

  test('a autorização é da linha do sujeito gravada nesta transação; nenhum gatilho muda', () => {
    expect(next).toHaveLength(1 + FENCES.length)
    const helper = next[0] as string
    expect(helper).toContain(
      'CREATE FUNCTION members.creation_subject_erasure_open(erased_kind text, erased_id uuid) RETURNS boolean',
    )
    expect(helper).toContain('FROM members.creation_subject_erasures e')
    expect(helper).toContain('e.subject_kind = erased_kind AND e.subject_id = erased_id')
    expect(helper).toContain('e.transaction_id = pg_current_xact_id()::text')
    const all = next.join('')
    for (const forbidden of [
      /CREATE\s+TRIGGER/i,
      /DROP\s/i,
      /ALTER\s+TABLE/i,
      /CONCURRENTLY/i,
      /COMMIT|BEGIN\s*;/i,
    ])
      expect({ forbidden: String(forbidden), found: forbidden.test(all) }).toEqual({
        forbidden: String(forbidden),
        found: false,
      })
  })
})

describe('0289: creation_subject_erasures no esquema do Drizzle', () => {
  test('tabela registrada, única por sujeito, com a transação e as réguas', () => {
    const config = getTableConfig(creationSubjectErasures)
    expect(config.schema).toBe('members')
    expect(config.name).toBe('creation_subject_erasures')
    expect(Object.values(schema)).toContain(creationSubjectErasures)
    expect(schema.schema.creationSubjectErasures).toBe(creationSubjectErasures)
    expect(config.columns.map((column) => column.name).sort()).toEqual(
      [
        'attempts',
        'completed_at',
        'created_at',
        'creator_account_snapshot_id',
        'id',
        'last_error',
        'revision',
        'locked_at',
        'not_before',
        'prefixes',
        'receipt',
        'subject_id',
        'subject_kind',
        'transaction_id',
        'updated_at',
      ].sort(),
    )
    expect(config.indexes.map((index) => index.config.name).sort()).toEqual([
      'creation_subject_erasures_due_idx',
      'creation_subject_erasures_subject_uq',
    ])
    expect(config.checks.map((check) => check.name).sort()).toEqual([
      'creation_subject_erasures_prefixes_ck',
      'creation_subject_erasures_state_ck',
      'creation_subject_erasures_subject_ck',
    ])
    // A régua dos prefixos não usa barra invertida nem colchete literal (vale igual no Postgres).
    for (const shapes of Object.values(CREATION_SUBJECT_ERASURE_PREFIX_SHAPES))
      for (const shape of shapes) expect(/[\\'"]/.test(shape)).toBe(false)
  })

  test('learner_profile_erasure_fences: a cerca do perfil sem linha canônica, uma por perfil', () => {
    const config = getTableConfig(learnerProfileErasureFences)
    expect(config.schema).toBe('members')
    expect(config.name).toBe('learner_profile_erasure_fences')
    expect(schema.schema.learnerProfileErasureFences).toBe(learnerProfileErasureFences)
    expect(
      config.columns.map((column) => [
        column.name,
        column.getSQLType(),
        column.notNull,
        column.primary,
      ]),
    ).toEqual([
      ['profile_id', 'uuid', true, true],
      ['operation_id', 'uuid', true, false],
      ['fenced_at', 'timestamp with time zone', true, false],
    ])
  })
})
