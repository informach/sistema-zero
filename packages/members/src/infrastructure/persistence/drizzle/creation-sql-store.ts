import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { LessonCreationStoreOrigin } from '../../../domain/creations/lesson-creation-protocol'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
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
  studioSealedHeads,
  studioSealedObjects,
} from './schema'

const legacyTables = {
  creations,
  floors: creationInventoryFloors,
  studioHeads: studioSealedHeads,
  studioObjects: studioSealedObjects,
  units: pintaCausalUnits,
  objects: pintaCausalObjects,
}
const canonicalTables = {
  creations: learningCreations,
  floors: learningCreationInventoryFloors,
  studioHeads: learningStudioSealedHeads,
  studioObjects: learningStudioSealedObjects,
  units: learningPintaCausalUnits,
  objects: learningPintaCausalObjects,
}

/** Só o contexto qualificado escolhe o store; tabelas/contas não vêm do comando ou de audience. */
export type CreationSqlStoreSelection =
  | { kind: 'legacy'; tables: typeof legacyTables }
  | {
      kind: 'canonical'
      identity: LearningStorageIdentity
      tables: typeof canonicalTables
      lesson?: LessonCreationStoreOrigin
    }

export const LEGACY_CREATION_STORE: CreationSqlStoreSelection = {
  kind: 'legacy',
  tables: legacyTables,
}
export function canonicalCreationSqlStore(
  identity: LearningStorageIdentity,
): CreationSqlStoreSelection {
  return { kind: 'canonical', identity: structuredClone(identity), tables: canonicalTables }
}
export function canonicalLessonCreationSqlStore(
  origin: LessonCreationStoreOrigin,
): CreationSqlStoreSelection {
  if (!(origin instanceof LessonCreationStoreOrigin)) throw new LearningConflictError()
  origin.assertCurrent()
  return {
    kind: 'canonical',
    identity: origin.context.identity,
    tables: canonicalTables,
    lesson: origin,
  }
}
export function creationStoreSubject(
  selection: CreationSqlStoreSelection,
  table: keyof typeof canonicalTables,
) {
  return selection.kind === 'canonical'
    ? eq(selection.tables[table].subjectKind, selection.identity.kind)
    : undefined
}
/** Protocolos Pinta/Estúdio canônicos nunca publicam nos endereços imutáveis da fonte antiga. */
export function creationProtocolObjectKey(
  selection: CreationSqlStoreSelection,
  physicalKey: string,
) {
  return selection.kind === 'legacy'
    ? physicalKey
    : selection.lesson
      ? canonicalLessonCreationObjectKey(
          selection.identity,
          selection.lesson.context.generationCreatedAt,
          physicalKey,
        )
      : canonicalCreationObjectKey(selection.identity, physicalKey)
}
export const floorConflict = (selection: CreationSqlStoreSelection) =>
  selection.kind === 'canonical'
    ? [
        selection.tables.floors.subjectKind,
        selection.tables.floors.userId,
        selection.tables.floors.tool,
      ]
    : [
        selection.tables.floors.userId,
        selection.tables.floors.audience,
        selection.tables.floors.tool,
      ]
export const studioHeadConflict = (selection: CreationSqlStoreSelection) =>
  selection.kind === 'canonical'
    ? [
        selection.tables.studioHeads.subjectKind,
        selection.tables.studioHeads.userId,
        selection.tables.studioHeads.itemId,
      ]
    : [
        selection.tables.studioHeads.userId,
        selection.tables.studioHeads.audience,
        selection.tables.studioHeads.itemId,
      ]

type Inserter = Pick<Database, 'insert'>
type CreatorRow<Row extends { accountId: string }> = Omit<Row, 'accountId'> & {
  accountId: string | null
}

/** The legacy store has no institutional origin. Never insert NULL there or invent an account. */
function legacyCreatorRow<Row extends { accountId: string | null }>(row: Row) {
  if (row.accountId === null) throw new LearningConflictError()
  return { ...row, accountId: row.accountId }
}
export function assertCreationStoreOwner(
  selection: CreationSqlStoreSelection,
  row: { userId: string; accountId: string | null; audience?: string },
) {
  if (selection.kind === 'legacy') {
    if (row.accountId === null) throw new LearningConflictError()
    return
  }
  const owner = learningSubjectCoordinates(selection.identity)
  if (
    row.userId !== owner.userId ||
    row.accountId !== owner.accountId ||
    row.audience !== learningAudience(selection.identity.kind)
  )
    throw new LearningConflictError()
}
/** Adaptadores só acrescentam a identidade às mesmas linhas; as regras SQL ficam nas primitivas. */
export function insertCreation(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  row: CreatorRow<typeof creations.$inferInsert>,
) {
  assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx.insert(selection.tables.creations).values({ ...row, subjectKind: selection.identity.kind })
    : tx.insert(selection.tables.creations).values(legacyCreatorRow(row))
}
export function insertCreationFloor(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  row: CreatorRow<typeof creationInventoryFloors.$inferInsert>,
) {
  assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx.insert(selection.tables.floors).values({ ...row, subjectKind: selection.identity.kind })
    : tx.insert(selection.tables.floors).values(legacyCreatorRow(row))
}
export function insertStudioHead(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  row: CreatorRow<typeof studioSealedHeads.$inferInsert>,
) {
  assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx
        .insert(selection.tables.studioHeads)
        .values({ ...row, subjectKind: selection.identity.kind })
    : tx.insert(selection.tables.studioHeads).values(legacyCreatorRow(row))
}
export function insertStudioObjects(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  rows: CreatorRow<typeof studioSealedObjects.$inferInsert>[],
) {
  for (const row of rows) assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx
        .insert(selection.tables.studioObjects)
        .values(rows.map((row) => ({ ...row, subjectKind: selection.identity.kind })))
    : tx.insert(selection.tables.studioObjects).values(rows.map(legacyCreatorRow))
}
export function insertPintaObjects(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  rows: CreatorRow<typeof pintaCausalObjects.$inferInsert>[],
) {
  for (const row of rows) assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx
        .insert(selection.tables.objects)
        .values(rows.map((row) => ({ ...row, subjectKind: selection.identity.kind })))
    : tx.insert(selection.tables.objects).values(rows.map(legacyCreatorRow))
}
export function insertPintaUnit(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  row: CreatorRow<typeof pintaCausalUnits.$inferInsert>,
) {
  assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx.insert(selection.tables.units).values({ ...row, subjectKind: selection.identity.kind })
    : tx.insert(selection.tables.units).values(legacyCreatorRow(row))
}
