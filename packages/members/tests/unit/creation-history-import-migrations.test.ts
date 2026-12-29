import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { getTableConfig } from 'drizzle-orm/pg-core'
import { CREATION_HISTORY_IMPORT_TABLES } from '../../src/domain/creations/creation-history-import'
import {
  creationHistoryImportRows,
  creationHistoryPrecopies,
  creationSourceUnfreezes,
} from '../../src/infrastructure/persistence/drizzle/creation-history-import.schema'
import { CREATION_HISTORY_V1_TABLES } from '../../src/infrastructure/persistence/drizzle/creation-history-import-conversion'
import {
  CREATION_HISTORY_ROW_DIGEST_COLUMNS,
  CREATION_HISTORY_ROW_DIGEST_VERSION,
} from '../../src/infrastructure/persistence/drizzle/creation-history-import-digest'
import { creationSourceImportObjects } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.schema'
import { learningLessonCreationObjects } from '../../src/infrastructure/persistence/drizzle/lesson-creation-intent.schema'
import {
  creationInventoryFloors,
  creations,
  learningCreationInventoryFloors,
  learningCreations,
  learningPintaCausalObjects,
  learningPintaCausalUnits,
  learningStudioSealedHeads,
  learningStudioSealedObjects,
  pintaCausalObjects,
  pintaCausalUnits,
  schema,
  studioSealedHeads,
  studioSealedObjects,
} from '../../src/infrastructure/persistence/drizzle/schema'

const folder = path.join(import.meta.dir, '../../src/infrastructure/persistence/drizzle/migrations')
const migration = (tag: string) => readFileSync(path.join(folder, `${tag}.sql`), 'utf8')
const statements = (tag: string) =>
  migration(tag)
    .split('--> statement-breakpoint')
    .map((part) => part.trim())
    .filter(Boolean)
const journal = JSON.parse(readFileSync(path.join(folder, 'meta/_journal.json'), 'utf8')) as {
  entries: { idx: number; tag: string }[]
}
/** A migration do lote pelo nome, não pelo número (a numeração muda na geração final). */
const tagOf = (name: string) => {
  const found = journal.entries.filter((entry) => entry.tag.endsWith(`_${name}`))
  if (found.length !== 1) throw new Error(`Migration ${name} ausente ou repetida no journal.`)
  return found[0]?.tag ?? ''
}
const IMPORT = tagOf('creation_history_import'),
  GUARDS = tagOf('creation_history_import_guards')

describe('virada, lote V4: migrations da importação (0305 e 0306)', () => {
  test('0305 só acrescenta colunas com padrão e os livros novos, sem constraint de proveniência', () => {
    const sql = migration(IMPORT)
    for (const table of CREATION_HISTORY_IMPORT_TABLES) {
      expect(sql).toContain(
        `ALTER TABLE "members"."${table}" ADD COLUMN "provenance" text DEFAULT 'native_intent' NOT NULL;`,
      )
      expect(sql).toContain(
        `ALTER TABLE "members"."${table}" ADD COLUMN "import_admission_id" uuid;`,
      )
    }
    expect(sql).not.toContain('_provenance_ck')
    expect(sql).toContain('CREATE TABLE "members"."creation_history_precopies"')
    expect(sql).toContain('CREATE TABLE "members"."creation_history_import_rows"')
    expect(sql).toContain('CREATE TABLE "members"."creation_source_unfreezes"')
    expect(sql).toContain('DROP CONSTRAINT "creation_import_objects_target_uq"')
    expect(sql).toContain('UNIQUE("cut_id","target_storage_key")')
  })

  test('a fila da aula aceita o objeto importado: sem bilhete, com a admissão, NOT VALID', () => {
    const sql = migration(IMPORT)
    expect(sql).toContain(
      'ALTER TABLE "members"."learning_lesson_creation_objects" ALTER COLUMN "ticket_hash" DROP NOT NULL;',
    )
    expect(sql).toContain(
      `ALTER TABLE "members"."learning_lesson_creation_objects" ADD COLUMN "provenance" text DEFAULT 'native_intent' NOT NULL;`,
    )
    expect(sql).toContain(
      'ALTER TABLE "members"."learning_lesson_creation_objects" ADD COLUMN "import_admission_id" uuid;',
    )
    const parts = statements(GUARDS)
    for (const name of [
      'learning_lesson_creation_objects_provenance_ck',
      'learning_lesson_creation_objects_import_admission_fk',
    ]) {
      const statement = parts.find((part) => part.includes(`"${name}"`))
      expect(statement?.endsWith('NOT VALID;')).toBe(true)
    }
    expect(
      parts.find((part) => part.includes('learning_lesson_creation_objects_provenance_ck')),
    ).toContain(
      "provenance='history_import' and import_admission_id is not null and ticket_hash is null",
    )
    // A FK da intenção segue igual: sem `ticket_hash`, ela não vale para a linha importada.
    expect(sql).not.toContain('lesson_creation_objects_intent_fk')
    expect(
      getTableConfig(learningLessonCreationObjects).columns.find((c) => c.name === 'ticket_hash')
        ?.notNull,
    ).toBe(false)
  })

  test('0306 cria as doze constraints NOT VALID e abre só as duas ações da importação', () => {
    const parts = statements(GUARDS)
    for (const table of CREATION_HISTORY_IMPORT_TABLES)
      for (const name of [`${table}_provenance_ck`, `${table}_import_admission_fk`]) {
        const statement = parts.find((part) => part.includes(`"${name}"`))
        expect(statement?.endsWith('NOT VALID;')).toBe(true)
      }
    const guard = parts.find((part) =>
      part.includes('FUNCTION members.guard_creation_cut_operation_row'),
    )
    expect(guard).toContain("'import_admission','import_commit'")
    expect(guard).not.toContain("'activate'")
    const receipt = parts.find((part) =>
      part.includes('FUNCTION members.check_creation_cut_receipt'),
    )
    expect(receipt).toContain(
      "accepted.kind IN ('import_admission','import_commit') AND p_before->>'state'='captured' AND p_after->>'state'='captured'",
    )
    // Nenhum gatilho novo nas tabelas canônicas vivas.
    for (const table of CREATION_HISTORY_IMPORT_TABLES)
      expect(
        parts.some((part) => part.includes(`TRIGGER`) && part.includes(` ON members.${table}`)),
      ).toBe(false)
    for (const ledger of [
      'creation_source_import_objects',
      'creation_history_precopies',
      'creation_history_import_rows',
      'creation_source_unfreezes',
    ])
      expect(
        parts.some(
          (part) =>
            part.includes('_append_only BEFORE') &&
            part.includes(`ON members.${ledger}`) &&
            part.includes('guard_creation_history_ledger_statement'),
        ),
      ).toBe(true)
  })

  test('0306: as cercas da cabeça selada e da paleta são o corpo anterior mais o bloco da volta', () => {
    const parts = statements(GUARDS)
    const guardsIndex = journal.entries.findIndex((entry) => entry.tag === GUARDS)
    // O corpo mais novo de cada função nas migrations ANTERIORES (hoje a 0290; depois da geração
    // final, o que a staging tiver de mais novo).
    const latestBefore = (head: string) => {
      let found: string | undefined
      for (const entry of journal.entries.slice(0, guardsIndex))
        for (const part of statements(entry.tag))
          if (part.startsWith(head) || part.startsWith(head.replace(' OR REPLACE', '')))
            found = part.replace('CREATE FUNCTION', 'CREATE OR REPLACE FUNCTION')
      return found
    }
    // Tira o bloco novo (do comentário `0297 creation_history_unfreeze` até `-- /0297`: o rótulo
    // do bloco guarda o número de quando o corpo foi escrito; a migration agora é a 0306).
    const strip = (text: string | undefined) => {
      if (!text) return null
      const start = text.indexOf('  -- 0297 creation_history_unfreeze:'),
        end = text.indexOf('-- /0297', start)
      return start < 0 || end < 0 ? null : text.slice(0, start) + text.slice(end + 9)
    }
    for (const name of ['pinta_palette_generation_fence', 'studio_sealed_head_fence']) {
      const head = `CREATE OR REPLACE FUNCTION members.${name}()`
      const before = latestBefore(head),
        after = parts.find((part) => part.startsWith(head))
      expect(typeof before).toBe('string')
      expect(strip(after)).toBe(before ?? '')
      // A coluna da proveniência só é lida na tabela canônica.
      expect(after).toContain("IF TG_OP = 'DELETE' AND native_store THEN")
    }
    const precopy = parts.find((part) =>
      part.startsWith('CREATE FUNCTION members.guard_creation_history_precopy_row()'),
    )
    expect(precopy).toContain("NEW.state<>'planned'")
    expect(
      parts.some((part) =>
        part.startsWith(
          'CREATE CONSTRAINT TRIGGER creation_source_unfreezes_with_control AFTER INSERT ON members.creation_source_unfreezes',
        ),
      ),
    ).toBe(true)
  })

  test('o VALIDATE não entra neste lote: nenhuma migration valida a proveniência', () => {
    // O drizzle-kit roda as pendentes numa transação só e seguraria as travas das duas
    // migrations juntas; o VALIDATE vai num lote posterior, depois da 0305 e da 0306 no ar.
    const tags = journal.entries.map((entry) => entry.tag)
    expect(tags).toContain(GUARDS)
    expect(tags.some((tag) => tag.includes('provenance_validate'))).toBe(false)
    for (const tag of tags) expect(migration(tag)).not.toContain('VALIDATE CONSTRAINT "learning_')
  })

  test('a proveniência existe só nas seis tabelas canônicas espelho, com o padrão nativo', () => {
    const canonical = [
      learningCreations,
      learningCreationInventoryFloors,
      learningStudioSealedHeads,
      learningStudioSealedObjects,
      learningPintaCausalUnits,
      learningPintaCausalObjects,
    ]
    expect(canonical.map((table) => getTableConfig(table).name)).toEqual([
      ...CREATION_HISTORY_IMPORT_TABLES,
    ])
    for (const table of canonical) {
      const columns = getTableConfig(table).columns
      const provenance = columns.find((column) => column.name === 'provenance')
      expect(provenance?.notNull).toBe(true)
      expect(provenance?.default).toBe('native_intent')
      expect(columns.find((column) => column.name === 'import_admission_id')?.notNull).toBe(false)
    }
    for (const table of [
      creations,
      creationInventoryFloors,
      studioSealedHeads,
      studioSealedObjects,
      pintaCausalUnits,
      pintaCausalObjects,
    ])
      expect(getTableConfig(table).columns.some((column) => column.name === 'provenance')).toBe(
        false,
      )
    expect(schema.creationHistoryPrecopies).toBe(creationHistoryPrecopies)
    expect(schema.creationHistoryImportRows).toBe(creationHistoryImportRows)
    expect(schema.creationSourceUnfreezes).toBe(creationSourceUnfreezes)
    expect(
      getTableConfig(creationSourceImportObjects).uniqueConstraints.map((unique) =>
        unique.columns.map((column) => column.name),
      ),
    ).toEqual([['cut_id', 'target_storage_key']])
  })

  test('a projeção 1 do hash da linha é exatamente o esquema destas tabelas na importação', () => {
    // O retrato do esquema na migration dos guardas do lote V4 (fixo: migrations depois dele
    // geram retratos novos). Uma coluna aditiva posterior não entra na projeção 1.
    const snapshot = JSON.parse(
      readFileSync(path.join(folder, `meta/${GUARDS.slice(0, 4)}_snapshot.json`), 'utf8'),
    ) as { tables: Record<string, { columns: Record<string, unknown> }> }
    const projection = CREATION_HISTORY_ROW_DIGEST_COLUMNS[CREATION_HISTORY_ROW_DIGEST_VERSION]
    expect(Object.keys(projection ?? {}).sort()).toEqual(
      [...Object.values(CREATION_HISTORY_V1_TABLES), ...CREATION_HISTORY_IMPORT_TABLES].sort(),
    )
    for (const [table, columns] of Object.entries(projection ?? {}))
      expect([...columns].sort()).toEqual(
        Object.keys(snapshot.tables[`members.${table}`]?.columns ?? {}).sort(),
      )
    // A projeção segue existindo no esquema de agora (nenhuma coluna dela some sem aviso).
    for (const table of [
      creations,
      creationInventoryFloors,
      studioSealedHeads,
      studioSealedObjects,
      pintaCausalUnits,
      pintaCausalObjects,
      learningCreations,
      learningCreationInventoryFloors,
      learningStudioSealedHeads,
      learningStudioSealedObjects,
      learningPintaCausalUnits,
      learningPintaCausalObjects,
    ]) {
      const config = getTableConfig(table)
      const now = new Set(config.columns.map((column) => column.name))
      for (const column of projection?.[config.name] ?? []) expect(now.has(column)).toBe(true)
    }
    expect(
      getTableConfig(creationHistoryImportRows).columns.map((column) => column.name),
    ).toContain('digest_version')
  })
})
