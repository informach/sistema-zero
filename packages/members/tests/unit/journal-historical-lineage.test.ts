import { describe, expect, test } from 'bun:test'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, sep } from 'node:path'
import {
  type HistoricalSchemaFacts,
  readHistoricalArchiveProofs,
  reconcileHistoricalJournal,
} from '../../scripts/journal-historical-lineage'
import { readJournal } from '../../scripts/journal-preflight'

const entries = readJournal()
const old59 = {
  hash: 'f53c45b632b72b800916840432781e6a1ddd6d1af76d5aec5f87fef2ae556519',
  createdAt: 1785800400000,
}
const old91 = {
  hash: '5cc54dbe3b41a559b3d7674b6ef1064c92c3737717e4f342516fc83f63d387f9',
  createdAt: 1789814273530,
}
const applied = [
  ...entries
    .filter((row) => row.idx <= 194)
    .map((row) => (row.idx === 59 ? old59 : { hash: row.hash, createdAt: row.when })),
  old91,
]
const schema: HistoricalSchemaFacts = {
  lessonStructuresPresent: true,
  columns: [
    {
      tableName: 'lesson_blocks',
      columnName: 'content_revision',
      nullable: 'NO',
      dataType: 'character varying',
      maximumLength: 32,
      defaultExpression: 'md5(((random())::text || (clock_timestamp())::text))',
    },
    {
      tableName: 'lesson_attachments',
      columnName: 'zappy_student_notebook',
      nullable: 'NO',
      dataType: 'boolean',
      maximumLength: null,
      defaultExpression: 'false',
    },
  ],
}
function fixture() {
  return { entries, applied, schema, archives: readHistoricalArchiveProofs() }
}

describe('linhagem histórica exata do Members', () => {
  test('história comprovada explica0059 e a0091 extra sem fabricar hash aplicado', () => {
    const result = reconcileHistoricalJournal(fixture())
    expect(result.ok).toBe(true)
    expect(result.strict.ok).toBe(false)
    expect(result.strict.wouldSkip.map((row) => row.tag)).toEqual(['0059_amused_retro_girl'])
    expect(result.strict.unknownApplied).toEqual(expect.arrayContaining([old59, old91]))
    expect(result.appliedKnown).toBe(result.strict.appliedKnown)
    expect(result.pending).toEqual(result.strict.pending)
    expect(result.wouldSkip).toHaveLength(0)
    expect(result.unknownApplied).toHaveLength(0)
    expect(result.recognized).toHaveLength(2)
    expect(
      applied.some((row) => row.hash === entries.find((entry) => entry.idx === 59)?.hash),
    ).toBe(false)
  })
  test('carimbo antigo ou hash adicional não é aceito por semelhança', () => {
    for (const altered of [
      applied.map((row) => (row.hash === old59.hash ? { ...row, createdAt: 1785705427360 } : row)),
      applied.map((row) =>
        row.hash === old91.hash ? { ...row, createdAt: row.createdAt + 1 } : row,
      ),
      [...applied, { hash: 'f'.repeat(64), createdAt: 1796122449484 }],
    ])
      expect(reconcileHistoricalJournal({ ...fixture(), applied: altered }).ok).toBe(false)
  })
  test('âncora atual alterada impede equivalência sem dispensar a divergência', () => {
    for (const idx of [59, 91]) {
      const altered = entries.map((row) =>
        row.idx === idx ? { ...row, hash: '0'.repeat(64) } : row,
      )
      expect(reconcileHistoricalJournal({ ...fixture(), entries: altered }).ok).toBe(false)
    }
  })
  test('DROP antigo não comprova a0091 atual nem sua coluna adicional', () => {
    const anchor = entries.find((row) => row.idx === 91)
    if (!anchor) throw new Error('0091 ausente.')
    const result = reconcileHistoricalJournal({
      ...fixture(),
      applied: applied.filter((row) => row.hash !== anchor.hash),
    })
    expect(result.ok).toBe(false)
    expect(result.unknownApplied).toContainEqual(old91)
    expect(result.wouldSkip.some((row) => row.idx === 91)).toBe(true)
  })
  test('integridade dos artefatos é requisito, não um booleano do operador', () => {
    const f = fixture()
    expect(reconcileHistoricalJournal({ ...f, archives: [] }).ok).toBe(false)
    expect(
      reconcileHistoricalJournal({
        ...f,
        archives: f.archives.map((row) => ({ ...row, sha256: '0'.repeat(64) })),
      }).ok,
    ).toBe(false)
    const directory = mkdtempSync(join(tmpdir(), 'sz-members-lineage-'))
    const resolved = realpathSync(directory),
      expected = realpathSync(tmpdir()) + sep
    if (!resolved.startsWith(expected) || !basename(resolved).startsWith('sz-members-lineage-'))
      throw new Error('Limpeza de fixture fora do diretório próprio.')
    try {
      for (const file of ['0059-original.sql.raw', '0091-retirada.sql.raw'])
        writeFileSync(
          join(directory, file),
          readFileSync(join(import.meta.dir, '../../scripts/journal-history', file)),
        )
      writeFileSync(join(directory, '0059-original.sql.raw'), 'SQL alterado para esta prova.')
      expect(() => readHistoricalArchiveProofs(directory)).toThrow(
        'MEMBERS_HISTORICAL_ARCHIVE_INTEGRITY_ERROR',
      )
    } finally {
      rmSync(resolved, { recursive: true })
    }
  })
  test('pós-condições divergentes impedem reconhecer qualquer linhagem aplicada', () => {
    const variants: HistoricalSchemaFacts[] = [
      { ...schema, lessonStructuresPresent: false },
      { ...schema, columns: [] },
      {
        ...schema,
        columns: schema.columns.map((row) =>
          row.columnName === 'content_revision' ? { ...row, maximumLength: 16 } : row,
        ),
      },
      {
        ...schema,
        columns: schema.columns.map((row): HistoricalSchemaFacts['columns'][number] => ({
          ...row,
          nullable: 'YES',
        })),
      },
      { ...schema, columns: schema.columns.map((row) => ({ ...row, defaultExpression: null })) },
      {
        ...schema,
        columns: schema.columns.map((row) =>
          row.columnName === 'content_revision'
            ? { ...row, defaultExpression: 'md5((random())::text) || (clock_timestamp())::text' }
            : row,
        ),
      },
      {
        ...schema,
        columns: [
          ...schema.columns,
          {
            tableName: 'lesson_structures',
            columnName: 'support_block_ids',
            nullable: 'NO',
            dataType: 'jsonb',
            maximumLength: null,
            defaultExpression: "'[]'::jsonb",
          },
        ],
      },
    ]
    for (const altered of variants)
      expect(reconcileHistoricalJournal({ ...fixture(), schema: altered }).ok).toBe(false)
  })
  test('histórico novo alinhado e banco vazio conservam a classificação estrita', () => {
    const fresh = reconcileHistoricalJournal({
      ...fixture(),
      applied: entries.slice(0, 195).map((row) => ({ hash: row.hash, createdAt: row.when })),
    })
    expect(fresh.ok).toBe(true)
    expect(fresh.recognized).toHaveLength(0)
    const empty = reconcileHistoricalJournal({
      ...fixture(),
      applied: [],
      schema: { lessonStructuresPresent: false, columns: [] },
    })
    expect(empty.ok).toBe(true)
    expect(empty.pending).toHaveLength(entries.length)
    expect(empty.recognized).toHaveLength(0)
  })
  test('as duas linhagens não resolvem a marca177 de produção nem fabricam178–184', () => {
    const productionLike = [
      ...applied.filter(
        (row) =>
          entries.some((entry) => entry.idx <= 176 && entry.hash === row.hash) ||
          row.hash === old59.hash ||
          row.hash === old91.hash,
      ),
      { hash: 'e'.repeat(64), createdAt: 1796067137600 },
    ]
    const result = reconcileHistoricalJournal({ ...fixture(), applied: productionLike })
    expect(result.ok).toBe(false)
    expect(
      result.wouldSkip.filter((row) => row.idx >= 178 && row.idx <= 184).map((row) => row.idx),
    ).toEqual([178, 179, 180, 181, 182, 183, 184])
    expect(result.unknownApplied).toContainEqual({ hash: 'e'.repeat(64), createdAt: 1796067137600 })
  })
})

test('Molda de produção exige a migration atual, carimbo e os dois enums comprovados', () => {
  const old = {
    hash: 'cfd7250ab7e06d3e4c365f1034c3d8bd34b7f8f918fa2a7a21e4d4af8ebccdb3',
    createdAt: 1796110731368,
  }
  const sample = {
    ...fixture(),
    applied: [...applied, old],
    schema: { ...schema, moldaEnumsPresent: true },
  }
  const verified = reconcileHistoricalJournal(sample)
  expect(verified.ok).toBe(true)
  expect(verified.strict.unknownApplied).toContainEqual(old)
  expect(reconcileHistoricalJournal({ ...sample, schema }).ok).toBe(false)
  expect(
    reconcileHistoricalJournal({
      ...sample,
      applied: [...applied, { ...old, createdAt: old.createdAt + 1 }],
    }).ok,
  ).toBe(false)
  for (const idx of [178, 179]) {
    const without = sample.applied.filter((row) => row.hash !== entries[idx]?.hash)
    expect(reconcileHistoricalJournal({ ...sample, applied: without }).ok).toBe(false)
  }
})
