import { expect, test } from 'bun:test'
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core'
import * as schema from '../../src/infrastructure/persistence/drizzle/pensa-history-schema'

/** Prepared metadata only; does not claim PostgreSQL, trigger, freeze or classification evidence. */
test('captura/decisão/head têm FKs exatas de observação, não somente IDs de planos', () => {
  const tables: PgTable[] = [
    schema.pensaHistoryPlans,
    schema.pensaHistoryItems,
    schema.pensaHistoryDecisions,
    schema.pensaHistoryHeads,
    schema.pensaSourceOperations,
    schema.pensaSourceControls,
  ]
  let checked = 0
  for (const table of tables)
    for (const key of getTableConfig(table).foreignKeys) {
      const ref = key.reference(),
        target = getTableConfig(ref.foreignTable),
        candidates = [
          ...target.primaryKeys.map((value) => value.columns.map((column) => column.name)),
          ...target.uniqueConstraints.map((value) => value.columns.map((column) => column.name)),
          ...target.columns.filter((column) => column.primary).map((column) => [column.name]),
        ]
      expect({
        constraint: key.getName(),
        exact: candidates.some(
          (columns) =>
            columns.length === ref.foreignColumns.length &&
            columns.every((name, index) => name === ref.foreignColumns[index]?.name),
        ),
      }).toEqual({ constraint: key.getName(), exact: true })
      checked++
    }
  expect(checked).toBe(5)
  const item = getTableConfig(schema.pensaHistoryDecisions).foreignKeys.find(
    (key) => key.getName() === 'pensa_history_decision_item_fk',
  )
  expect(item?.reference().columns.map((column) => column.name)).toEqual([
    'plan_id',
    'key_sha256',
    'row_sha256',
  ])
  const head = getTableConfig(schema.pensaHistoryHeads).foreignKeys[0]
  expect(head?.reference().columns.map((column) => column.name)).toEqual([
    'decision_id',
    'key_sha256',
    'row_sha256',
  ])
  expect(schema.pensaHistoryPlans.createdAt.getSQLType()).toBe('timestamp(6) with time zone')
})
