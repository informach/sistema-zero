import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CreationCutBeginSchema,
  CreationCutViewSchema,
  creationCutInitialHash,
  creationCutPageHash,
  creationCutRequestHash,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import { getTableConfig, PgDialect } from 'drizzle-orm/pg-core'
import { CreationCutOperationRecordSchema } from '../../src/domain/creations/creation-source-cut'
import * as historyLeaf from '../../src/infrastructure/persistence/drizzle/creation-history.schema'
import {
  creationSourceCutItems,
  creationSourceCutOperations,
  creationSourceCuts,
  creationSourceImportObjects,
} from '../../src/infrastructure/persistence/drizzle/creation-source-cut.schema'
import { assertAcceptedCreationCutView } from '../../src/infrastructure/persistence/drizzle/creation-source-cut-records'
import { schema } from '../../src/infrastructure/persistence/drizzle/schema'

test('four C1 tables are registered without editorial/account cascades or runtime activation', () => {
  const tables = [
    creationSourceCuts,
    creationSourceCutItems,
    creationSourceCutOperations,
    creationSourceImportObjects,
  ]
  expect(tables.map((table) => getTableConfig(table).name)).toEqual([
    'creation_source_cuts',
    'creation_source_cut_items',
    'creation_source_cut_operations',
    'creation_source_import_objects',
  ])
  expect(schema.creationSourceCuts).toBe(creationSourceCuts)
  expect(schema.creationSourceCutItems).toBe(creationSourceCutItems)
  expect(schema.creationSourceCutOperations).toBe(creationSourceCutOperations)
  expect(schema.creationSourceImportObjects).toBe(creationSourceImportObjects)
  for (const table of tables) {
    for (const fk of getTableConfig(table).foreignKeys) {
      expect(fk.onDelete).not.toBe('cascade')
      expect(['users', 'profiles', 'courses', 'lessons', 'lesson_blocks']).not.toContain(
        getTableConfig(fk.reference().foreignTable).name,
      )
    }
    expect(
      getTableConfig(table)
        .columns.map((column) => column.name)
        .some((name) => /session|token|payload|document/.test(name)),
    ).toBe(false)
  }
})

test('neutral extraction keeps the same six table objects in the main schema', () => {
  expect(schema.creationHistoryPlans).toBe(historyLeaf.creationHistoryPlans)
  expect(schema.creationHistoryItems).toBe(historyLeaf.creationHistoryItems)
  expect(schema.creationHistoryDecisions).toBe(historyLeaf.creationHistoryDecisions)
  expect(schema.creationHistoryHeads).toBe(historyLeaf.creationHistoryHeads)
  expect(schema.creationSourceOperations).toBe(historyLeaf.creationSourceOperations)
  expect(schema.creationSourceControls).toBe(historyLeaf.creationSourceControls)
})

test('every prepared FK references an exact declared unique tuple, not a subset of a primary key', () => {
  for (const table of [
    creationSourceCuts,
    creationSourceCutItems,
    creationSourceCutOperations,
    creationSourceImportObjects,
  ]) {
    for (const fk of getTableConfig(table).foreignKeys) {
      const reference = fk.reference(),
        target = getTableConfig(reference.foreignTable),
        names = reference.foreignColumns.map((column) => column.name)
      const candidates = [
        ...target.primaryKeys.map((key) => key.columns),
        ...target.uniqueConstraints.map((key) => key.columns),
        ...target.columns.filter((column) => column.primary).map((column) => [column]),
      ]
      expect(
        candidates.some(
          (columns) =>
            JSON.stringify(columns.map((column) => column.name)) === JSON.stringify(names),
        ),
      ).toBe(true)
    }
  }
})
test('item captures bind the exact V1 snapshot, decision tuple and immutable generation UTC6', () => {
  const config = getTableConfig(creationSourceCutItems)
  const capture = config.foreignKeys
    .find((key) => key.getName() === 'creation_cut_items_capture_fk')
    ?.reference()
  const generation = config.foreignKeys
    .find((key) => key.getName() === 'creation_cut_items_generation_fk')
    ?.reference()
  expect(capture?.foreignColumns.map((column) => column.name)).toEqual([
    'plan_id',
    'user_id',
    'physical_audience',
    'scope',
    'tool',
    'scope_ref',
    'source_hash',
  ])
  expect(generation?.foreignColumns.map((column) => column.name)).toEqual([
    'subject_kind',
    'subject_id',
    'creator_account_snapshot_id',
    'auth_created_at',
  ])
  expect(creationSourceCutItems.targetAuthCreatedAt.getSQLType()).toBe(
    'timestamp(6) with time zone',
  )
})
test('object provenance includes admission kind/tool/item/source target and cannot reference a global operation', () => {
  const admission = getTableConfig(creationSourceImportObjects)
    .foreignKeys.find((key) => key.getName() === 'creation_import_objects_admission_fk')
    ?.reference()
  expect(admission?.columns.map((column) => column.name)).toEqual([
    'admission_id',
    'admission_kind',
    'cut_id',
    'key_hash',
    'item_hash',
    'tool',
    'scope_ref',
    'target_kind',
    'target_id',
    'target_creator_account_snapshot_id',
    'target_auth_created_at',
    'admission_hash',
  ])
  const item = getTableConfig(creationSourceCutOperations)
    .foreignKeys.find((key) => key.getName() === 'creation_cut_operation_item_fk')
    ?.reference()
  expect(item?.columns.map((column) => column.name)).toContain('source_hash')
  expect(item?.foreignColumns.map((column) => column.name)).toContain('target_auth_created_at')
  const domain = getTableConfig(creationSourceCutOperations)
    .foreignKeys.find((key) => key.getName() === 'creation_cut_operation_domain_fk')
    ?.reference()
  expect(domain?.foreignColumns.map((column) => column.name)).toEqual([
    'subject_kind',
    'subject_id',
    'creator_account_snapshot_id',
    'auth_created_at',
    'domain',
    'receipt_ref',
    'origin_hash',
  ])
})

test('measured bytes do not authorize retirement in the prepared object schema', () => {
  const check = getTableConfig(creationSourceImportObjects).checks.find(
    (check) => check.name === 'creation_import_objects_receipt_check',
  )
  if (!check) throw Error('missing object state guard')
  const sql = new PgDialect().sqlToQuery(check.value).sql
  expect(sql).toContain("'planned'")
  expect(sql).toContain("'measured'")
  expect(sql).not.toContain("'retired'")
})
test('immutable operation receipt correlates full command, actor, view revision and original timestamp', () => {
  const actorId = randomUUID(),
    command = CreationCutBeginSchema.parse({
      purpose: 'creation_source_cut_v1',
      action: 'begin',
      id: randomUUID(),
      freeze: { operationId: randomUUID(), version: 1 },
    })
  const at = '2026-12-03T16:00:00.000123Z'
  const view = CreationCutViewSchema.parse({
    id: command.id,
    freeze: command.freeze,
    revision: 0,
    state: 'capturing',
    chainHash: creationCutInitialHash(command.id, command.freeze),
    manifestHash: null,
    lastCursor: null,
    endReached: false,
    pageCount: 0,
    itemCount: 0,
    unresolvedCount: 0,
    createdAt: at,
    updatedAt: at,
  })
  const record = {
    version: 'creation-source-cut-operation-v1',
    actorId,
    command,
    requestHash: creationCutRequestHash(actorId, command),
    beforeView: null,
    result: { view, items: [] },
    createdAt: at,
  }
  expect(CreationCutOperationRecordSchema.safeParse(record).success).toBe(true)
  const accepted = CreationCutOperationRecordSchema.parse(record)
  expect(() =>
    assertAcceptedCreationCutView(view, creationCutValueHash('view', view), accepted),
  ).not.toThrow()
  const altered = { ...view, chainHash: 'f'.repeat(64) }
  expect(() =>
    assertAcceptedCreationCutView(altered, creationCutValueHash('view', altered), accepted),
  ).toThrow()
  expect(() =>
    assertAcceptedCreationCutView(view, creationCutValueHash('view', view), null),
  ).toThrow()
  expect(
    CreationCutOperationRecordSchema.safeParse({ ...record, actorId: randomUUID() }).success,
  ).toBe(false)
  expect(
    CreationCutOperationRecordSchema.safeParse({
      ...record,
      result: { view: { ...view, revision: 1 }, items: [] },
    }).success,
  ).toBe(false)
  expect(
    CreationCutOperationRecordSchema.safeParse({
      ...record,
      createdAt: '2026-12-03T16:00:00.000124Z',
    }).success,
  ).toBe(false)
})

test('capture receipt must link the original cursor, revision and page chain, without an invented sealed result', () => {
  const actorId = randomUUID(),
    id = randomUUID(),
    freeze = { operationId: randomUUID(), version: 1 as const },
    at = '2026-12-03T16:00:00.000123Z'
  const beforeView = CreationCutViewSchema.parse({
    id,
    freeze,
    revision: 0,
    state: 'capturing',
    chainHash: creationCutInitialHash(id, freeze),
    manifestHash: null,
    lastCursor: null,
    endReached: false,
    pageCount: 0,
    itemCount: 0,
    unresolvedCount: 0,
    createdAt: at,
    updatedAt: at,
  })
  const command = {
    purpose: 'creation_source_cut_v1',
    action: 'capture',
    id: randomUUID(),
    cutId: id,
    expectedRevision: 0,
    after: null,
    limit: 1,
  }
  const view = {
    ...beforeView,
    revision: 1,
    state: 'captured',
    endReached: true,
    pageCount: 1,
    chainHash: creationCutPageHash({
      previousHash: beforeView.chainHash,
      cutId: id,
      page: 0,
      after: null,
      lastCursor: null,
      endReached: true,
      items: [],
    }),
  }
  const record = {
    version: 'creation-source-cut-operation-v1',
    actorId,
    command,
    requestHash: creationCutRequestHash(actorId, command),
    beforeView,
    result: { view, items: [] },
    createdAt: at,
  }
  expect(CreationCutOperationRecordSchema.safeParse(record).success).toBe(true)
  expect(CreationCutOperationRecordSchema.safeParse({ ...record, beforeView: null }).success).toBe(
    false,
  )
  expect(
    CreationCutOperationRecordSchema.safeParse({
      ...record,
      result: { view: { ...view, pageCount: 2 }, items: [] },
    }).success,
  ).toBe(false)
  expect(
    CreationCutOperationRecordSchema.safeParse({
      ...record,
      result: {
        view: { ...view, state: 'manifest_sealed', manifestHash: 'a'.repeat(64) },
        items: [],
      },
    }).success,
  ).toBe(false)
})
