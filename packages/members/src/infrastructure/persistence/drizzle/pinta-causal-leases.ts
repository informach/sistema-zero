import { and, eq, inArray, lte, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import {
  type CreationSqlStoreSelection,
  creationStoreSubject,
  LEGACY_CREATION_STORE,
} from './creation-sql-store'
import { creatorAccountMatches } from './creator-account-matches'
import type { LearningStorageSqlBudget } from './learning-storage-context'
import type { Tx } from './pinta-causal-store'

export async function expirePintaUnits(
  tx: Tx,
  scope: { userId: string; accountId: string | null; audience: CourseAudience },
  now: Date,
  individual = false,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
  budget?: LearningStorageSqlBudget,
) {
  const { creations: c, units: u } = selection.tables
  await budget?.()
  const ids = await tx
    .update(u)
    .set({ state: 'expired', intent: null, pages: null })
    .where(
      and(
        creationStoreSubject(selection, 'units'),
        eq(u.userId, scope.userId),
        creatorAccountMatches(u.accountId, scope.accountId),
        eq(u.audience, scope.audience),
        inArray(u.state, ['collecting', 'reserved']),
        lte(u.expiresAt, now),
      ),
    )
    .returning({ id: u.opId })
  if (!ids.length) return []
  if (individual) {
    await budget?.()
    await tx.execute(sql`select set_config('members.pinta_graph_writer','unit-v1',true)`)
  }
  const released = ids.map((o) => o.id)
  await budget?.()
  await tx
    .update(c)
    .set(clearPending())
    .where(
      and(
        creationStoreSubject(selection, 'creations'),
        eq(c.userId, scope.userId),
        creatorAccountMatches(c.accountId, scope.accountId),
        eq(c.audience, scope.audience),
        eq(c.tool, 'pinta'),
        inArray(c.pendingUnit, released),
      ),
    )
  if (individual) {
    await budget?.()
    await tx.execute(sql`select set_config('members.pinta_graph_writer','',true)`)
  }
  return released
}

/** Zera a reserva em voo (a lixeira e a recusa por quota no commit fazem isso). */
export function clearPending() {
  return {
    pendingUnit: null,
    pendingBinding: null,
    pendingAttestation: null,
    pendingPedagogicalContent: null,
    pendingParts: null,
    pendingRevision: null,
    pendingFormatVersion: null,
    pendingInventoryReader: null,
    pendingPaletteWrite: null,
    pendingBytes: null,
    pendingName: null,
    pendingKind: null,
    pendingItemUpdatedAt: null,
    pendingThumb: null,
    pendingContentFingerprint: null,
  }
}
