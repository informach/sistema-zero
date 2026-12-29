import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { getTableConfig, PgDialect } from 'drizzle-orm/pg-core'
import { creationSourceOperations } from '../../src/infrastructure/persistence/drizzle/creation-history.schema'
import { creationSourceDeactivations } from '../../src/infrastructure/persistence/drizzle/creation-history-import.schema'
import { creationSourceCutSkips } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.schema'
import {
  creationSubjectBindingRenewals,
  schema,
} from '../../src/infrastructure/persistence/drizzle/schema'

/** Virada, lote V7a: as migrations da ativação (a gerada e a custom), achadas pelo nome. */
const folder = path.join(import.meta.dir, '../../src/infrastructure/persistence/drizzle/migrations')
const journal = JSON.parse(readFileSync(path.join(folder, 'meta/_journal.json'), 'utf8')) as {
  entries: { idx: number; tag: string }[]
}
const tagOf = (name: string) => {
  const found = journal.entries.filter((entry) => entry.tag.endsWith(`_${name}`))
  if (found.length !== 1) throw new Error(`Migration ${name} ausente ou repetida no journal.`)
  return found[0]?.tag ?? ''
}
const migration = (tag: string) => readFileSync(path.join(folder, `${tag}.sql`), 'utf8')
const statements = (tag: string) =>
  migration(tag)
    .split('--> statement-breakpoint')
    .map((part) => part.trim())
    .filter(Boolean)
const ACTIVATION = tagOf('creation_source_activation'),
  GUARDS = tagOf('creation_source_activation_guards')
const index = (tag: string) => journal.entries.findIndex((entry) => entry.tag === tag)
/** O corpo mais novo de uma função nas migrations anteriores à dos guardas da ativação. */
function latestBefore(name: string) {
  let found: string | undefined
  for (const entry of journal.entries.slice(0, index(GUARDS)))
    for (const part of statements(entry.tag)) {
      const body = part.replace(/^(--[^\n]*\n)+/, '')
      if (
        body.startsWith(`CREATE FUNCTION members.${name}(`) ||
        body.startsWith(`CREATE OR REPLACE FUNCTION members.${name}(`)
      )
        found = body.replace('CREATE FUNCTION', 'CREATE OR REPLACE FUNCTION')
    }
  return found ?? ''
}
function inGuards(name: string) {
  return (
    statements(GUARDS)
      .map((part) => part.replace(/^(--[^\n]*\n)+/, ''))
      .find((part) => part.startsWith(`CREATE OR REPLACE FUNCTION members.${name}(`)) ?? ''
  )
}

describe('virada, lote V7a: migrations da ativação', () => {
  test('a gerada vem depois da 0306 e a custom logo depois dela', () => {
    expect(index(ACTIVATION)).toBeGreaterThan(index(tagOf('creation_history_import_guards')))
    expect(index(GUARDS)).toBe(index(ACTIVATION) + 1)
  })

  test('a CHECK das operações aceita canonical/2 (com a linha de base nativa) e segue aceitando frozen/1', () => {
    const sql = migration(ACTIVATION)
    const column = (name: string) => `"members"."creation_source_operations"."${name}"`
    expect(sql).toContain(
      `"creation_source_operations_state_check" CHECK (((${column('mode')}='frozen' and ${column('version')}=1 and ${column('native_baseline')} is null) or (${column('mode')}='canonical' and ${column('version')}=2 and jsonb_typeof(${column('native_baseline')})='array')) is true)`,
    )
    // A coluna entra nula: as linhas frozen/1 que já existem seguem válidas.
    expect(sql).toContain(
      'ALTER TABLE "members"."creation_source_operations" ADD COLUMN "native_baseline" jsonb;',
    )
    const check = getTableConfig(creationSourceOperations).checks.find(
      (entry) => entry.name === 'creation_source_operations_state_check',
    )
    if (!check) throw new Error('CHECK ausente')
    const text = new PgDialect().sqlToQuery(check.value).sql
    expect(text).toContain(`"mode"='frozen' and`)
    expect(text).toContain(`"mode"='canonical' and`)
    expect(sql).toContain("'abort','activate','deactivate')")
  })

  test('os três livros novos estão no esquema e na migration gerada', () => {
    const sql = migration(ACTIVATION)
    for (const table of [
      creationSourceCutSkips,
      creationSourceDeactivations,
      creationSubjectBindingRenewals,
    ]) {
      const name = getTableConfig(table).name
      expect(sql).toContain(`CREATE TABLE "members"."${name}"`)
    }
    expect(schema.creationSourceCutSkips).toBe(creationSourceCutSkips)
    expect(schema.creationSourceDeactivations).toBe(creationSourceDeactivations)
    expect(schema.creationSubjectBindingRenewals).toBe(creationSubjectBindingRenewals)
    // A renovação sai em cascata com o vínculo; o resto nunca cascateia.
    const cascades = getTableConfig(creationSubjectBindingRenewals)
      .foreignKeys.filter((key) => key.onDelete === 'cascade')
      .map((key) => key.getName())
    expect(cascades).toEqual(['creation_binding_renewal_binding_fk'])
    for (const table of [creationSourceCutSkips, creationSourceDeactivations])
      expect(getTableConfig(table).foreignKeys.some((key) => key.onDelete === 'cascade')).toBe(
        false,
      )
  })

  test('as três funções do corte são o corpo anterior mais só as transições da ativação', () => {
    const operation = inGuards('guard_creation_cut_operation_row')
    const block = operation.slice(
      operation.indexOf('  -- 0308 creation_source_activation:'),
      operation.indexOf('  -- /0308') + '  -- /0308\n'.length,
    )
    expect(block.length).toBeGreaterThan(0)
    expect(
      operation
        .replace(block, '')
        .replace(
          ",'import_admission','import_commit','activate','deactivate')",
          ",'import_admission','import_commit')",
        ),
    ).toBe(latestBefore('guard_creation_cut_operation_row'))

    const receipt = inGuards('check_creation_cut_receipt')
    const activation =
      "\n        OR (accepted.kind='activate' AND p_before->>'state'='manifest_sealed' AND p_after->>'state'='activated')\n        OR (accepted.kind='deactivate' AND p_before->>'state'='activated' AND p_after->>'state'='manifest_sealed')"
    expect(receipt).toContain(activation)
    expect(receipt.replace(activation, '')).toBe(latestBefore('check_creation_cut_receipt'))

    const header = inGuards('guard_creation_cut_header_row')
    expect(
      header
        .replace(
          "OLD.state NOT IN ('capturing','captured','manifest_sealed','activated')",
          "OLD.state NOT IN ('capturing','captured','manifest_sealed')",
        )
        .replace(
          "(OLD.state='manifest_sealed' AND NEW.state IN ('aborted','activated'))\n         OR (OLD.state='activated' AND NEW.state='manifest_sealed'))",
          "(OLD.state='manifest_sealed' AND NEW.state='aborted'))",
        ),
    ).toBe(latestBefore('guard_creation_cut_header_row'))
  })

  test('os livros só crescem; a renovação só sai na cascata do vínculo; sair de canonical exige a desativação', () => {
    const parts = statements(GUARDS).map((part) => part.replace(/^(--[^\n]*\n)+/, ''))
    for (const ledger of [
      'creation_source_operations',
      'creation_source_cut_skips',
      'creation_source_deactivations',
    ])
      expect(
        parts.some(
          (part) =>
            part.includes('BEFORE UPDATE OR DELETE OR TRUNCATE ON members.') &&
            part.includes(`ON members.${ledger}\n`) &&
            part.includes('guard_creation_activation_ledger_statement'),
        ),
      ).toBe(true)
    const renewal = parts.find((part) =>
      part.startsWith('CREATE TRIGGER creation_subject_binding_renewals_no_update'),
    )
    expect(renewal).toContain('BEFORE UPDATE OR TRUNCATE ON')
    expect(renewal).not.toContain('DELETE')
    // O DELETE da renovação só passa com o vínculo já apagado (a cascata).
    expect(
      parts.some((part) =>
        part.startsWith(
          [
            'CREATE TRIGGER creation_subject_binding_renewals_delete BEFORE DELETE ON members.creation_subject_binding_renewals',
            '  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_binding_renewal_delete();',
          ].join('\n'),
        ),
      ),
    ).toBe(true)
    const renewalDelete = parts.find((part) =>
      part.startsWith('CREATE FUNCTION members.guard_creation_binding_renewal_delete()'),
    )
    expect(renewalDelete).toContain('IF EXISTS(SELECT 1 FROM members.creation_subject_bindings b')
    expect(renewalDelete).toContain('RETURN OLD;')
    for (const trigger of [
      'CREATE CONSTRAINT TRIGGER creation_source_operations_activation AFTER INSERT ON members.creation_source_operations',
      'CREATE CONSTRAINT TRIGGER creation_source_controls_canonical AFTER INSERT OR UPDATE ON members.creation_source_controls',
      'CREATE CONSTRAINT TRIGGER creation_source_deactivations_with_control AFTER INSERT ON members.creation_source_deactivations',
    ])
      expect(parts.some((part) => part.startsWith(trigger))).toBe(true)
    // Revisão: sair de canonical (para qualquer estado) exige a desativação daquela ativação na
    // mesma transação, ANTES do retorno de quem não fica em canonical; e o recibo da ativação é a
    // transição mais recente do corte.
    const control = parts.find((part) =>
      part.startsWith('CREATE FUNCTION members.guard_creation_source_canonical_control()'),
    )
    const leaving = String(control).indexOf("IF TG_OP='UPDATE' AND OLD.mode='canonical'"),
      staying = String(control).indexOf("IF NEW.mode<>'canonical' THEN RETURN NULL; END IF;")
    expect(leaving).toBeGreaterThan(0)
    expect(staying).toBeGreaterThan(leaving)
    expect(control).toContain('FROM members.creation_source_deactivations d')
    expect(control).toContain('WHERE d.activation_operation_id=OLD.operation_id')
    expect(control).toContain('AND k.revision=o.result_revision')
  })
})
