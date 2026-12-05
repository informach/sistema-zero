import { and, eq, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type { CreationTool } from '../../../domain/creations/creation'
import { PALETTE_LIBRARY_ITEM_ID } from '../../../domain/creations/palette-library'
import { PintaCausalError } from '../../../domain/creations/pinta-causal-graph'
import { LearningStorageUnavailableError } from '../../../domain/learning/learning-storage.errors'
import {
  assertCreationStoreOwner,
  type CreationSqlStoreSelection,
  creationStoreSubject,
  floorConflict,
  LEGACY_CREATION_STORE,
} from './creation-sql-store'
import type { Database } from './db'

export interface PintaCausalActor {
  userId: string
  accountId: string | null
  audience: CourseAudience
}

export function personalPinta(tool: CreationTool, itemId?: string) {
  return tool === 'pinta' && itemId !== PALETTE_LIBRARY_ITEM_ID
}

export async function pintaScope(
  db: Pick<Database, 'select'>,
  userId: string,
  audience: CourseAudience,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
) {
  const floors = selection.tables.floors
  const [state] = await db
    .select()
    .from(floors)
    .where(
      and(
        creationStoreSubject(selection, 'floors'),
        eq(floors.userId, userId),
        eq(floors.audience, audience),
        eq(floors.tool, 'pinta'),
      ),
    )
  return {
    accountId: state?.accountId,
    epoch: state?.graphEpoch ?? 0n,
    floor: state?.requiredVersion ?? 1,
    protected: state?.requiresCausalRead ?? false,
  }
}

export async function assertIndividualPinta(
  db: Pick<Database, 'select'>,
  userId: string,
  audience: CourseAudience,
  tool: CreationTool,
  itemId?: string,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
) {
  if (personalPinta(tool, itemId) && (await pintaScope(db, userId, audience, selection)).protected)
    throw new PintaCausalError('protocol-required')
}

export async function bumpPintaEpoch(
  db: Pick<Database, 'insert'>,
  actor: PintaCausalActor,
  protect = false,
  floor = 1,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
) {
  const floors = selection.tables.floors
  assertCreationStoreOwner(selection, actor)
  const values = {
    ...actor,
    tool: 'pinta' as const,
    graphEpoch: 1n,
    requiredVersion: floor,
    requiresCausalRead: protect,
  }
  const conflict = {
    target: floorConflict(selection),
    set: {
      graphEpoch: sql`${floors.graphEpoch} + 1`,
      requiredVersion: sql`greatest(${floors.requiredVersion},${floor})`,
      requiresCausalRead: sql`${floors.requiresCausalRead} or ${protect}`,
    },
  }
  const legacyValues = () => {
    if (actor.accountId === null) throw new LearningStorageUnavailableError()
    return { ...values, accountId: actor.accountId }
  }
  // O ramo estreita o builder concreto; ambos preservam a mesma projeção SQL de uma coluna.
  const rows =
    selection.kind === 'canonical'
      ? await db
          .insert(selection.tables.floors)
          .values({ ...values, subjectKind: selection.identity.kind })
          .onConflictDoUpdate(conflict)
          .returning({ epoch: selection.tables.floors.graphEpoch })
      : await db
          .insert(selection.tables.floors)
          .values(legacyValues())
          .onConflictDoUpdate(conflict)
          .returning({ epoch: selection.tables.floors.graphEpoch })
  const row = rows[0]
  if (!row || typeof row.epoch !== 'bigint') throw new LearningStorageUnavailableError()
  return row.epoch
}
