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
export function assertCreationStoreOwner(
  selection: CreationSqlStoreSelection,
  row: { userId: string; accountId: string; audience?: string },
) {
  if (selection.kind === 'legacy') return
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
  row: typeof creations.$inferInsert,
) {
  assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx.insert(selection.tables.creations).values({ ...row, subjectKind: selection.identity.kind })
    : tx.insert(selection.tables.creations).values(row)
}
export function insertCreationFloor(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  row: typeof creationInventoryFloors.$inferInsert,
) {
  assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx.insert(selection.tables.floors).values({ ...row, subjectKind: selection.identity.kind })
    : tx.insert(selection.tables.floors).values(row)
}
export function insertStudioHead(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  row: typeof studioSealedHeads.$inferInsert,
) {
  assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx
        .insert(selection.tables.studioHeads)
        .values({ ...row, subjectKind: selection.identity.kind })
    : tx.insert(selection.tables.studioHeads).values(row)
}
export function insertStudioObjects(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  rows: (typeof studioSealedObjects.$inferInsert)[],
) {
  for (const row of rows) assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx
        .insert(selection.tables.studioObjects)
        .values(rows.map((row) => ({ ...row, subjectKind: selection.identity.kind })))
    : tx.insert(selection.tables.studioObjects).values(rows)
}
export function insertPintaObjects(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  rows: (typeof pintaCausalObjects.$inferInsert)[],
) {
  for (const row of rows) assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx
        .insert(selection.tables.objects)
        .values(rows.map((row) => ({ ...row, subjectKind: selection.identity.kind })))
    : tx.insert(selection.tables.objects).values(rows)
}
export function insertPintaUnit(
  tx: Inserter,
  selection: CreationSqlStoreSelection,
  row: typeof pintaCausalUnits.$inferInsert,
) {
  assertCreationStoreOwner(selection, row)
  return selection.kind === 'canonical'
    ? tx.insert(selection.tables.units).values({ ...row, subjectKind: selection.identity.kind })
    : tx.insert(selection.tables.units).values(row)
}
