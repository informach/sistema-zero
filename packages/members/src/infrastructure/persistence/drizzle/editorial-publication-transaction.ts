import type { EditorialTargetKind } from '@sistemazero/core/editorial'
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm'
import {
  assertPublicationItems,
  type EditorialPublicationItem,
  publicationItems,
} from '../../../domain/editorial/publication'
import type { Database } from './db'
import { editorialChecks, editorialItems } from './editorial.schema'

export type EditorialTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export interface EditorialLockTarget {
  kind: EditorialTargetKind
  id: string
}
const key = (target: EditorialLockTarget) => `editorial-publication:${target.kind}:${target.id}`
/** Metadata writers never take a content row lock after this lock; publishers already own theirs. */
export async function lockEditorialTargets(
  tx: EditorialTransaction,
  targets: readonly (EditorialLockTarget | null | undefined)[],
): Promise<void> {
  for (const name of [
    ...new Set(targets.flatMap((target) => (target ? [key(target)] : []))),
  ].sort())
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${name},0))`)
}

/** Authoritative qualification, content effect and card closure share the caller's SQL transaction. */
export async function withEditorialPublicationInTransaction<T>(
  tx: EditorialTransaction,
  target: EditorialLockTarget,
  publication: { goingLive: boolean } | null,
  write: () => Promise<T>,
  didWrite: (result: T) => boolean = () => true,
): Promise<T> {
  await lockEditorialTargets(tx, [target])
  const rows = publication
    ? await tx
        .select()
        .from(editorialItems)
        .where(
          and(
            eq(editorialItems.targetKind, target.kind),
            eq(editorialItems.targetId, target.id),
            ne(editorialItems.stage, 'publicado'),
          ),
        )
        .orderBy(asc(editorialItems.id))
        .for('update')
    : []
  const checks = rows.length
    ? await tx
        .select()
        .from(editorialChecks)
        .where(
          inArray(
            editorialChecks.itemId,
            rows.map((row) => row.id),
          ),
        )
    : []
  const candidates: EditorialPublicationItem[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    kind: row.kind,
    stage: row.stage,
    author:
      row.authorUserId && row.authorName
        ? { userId: row.authorUserId, name: row.authorName }
        : null,
    checks: checks
      .filter((check) => check.itemId === row.id)
      .map((check) => ({
        key: check.checkKey,
        doneBy: { userId: check.doneByUserId, name: check.doneByName },
        doneAt: check.doneAt.toISOString(),
        note: check.note,
      })),
  }))
  const qualified = publication
    ? publicationItems(candidates, target.kind, publication.goingLive)
    : []
  assertPublicationItems(qualified)
  const result = await write()
  if (qualified.length && didWrite(result)) {
    const now = new Date()
    await tx
      .update(editorialItems)
      .set({
        stage: 'publicado',
        publishedAt: now,
        updatedAt: now,
        version: sql`${editorialItems.version}+1`,
      })
      .where(
        inArray(
          editorialItems.id,
          qualified.map((item) => item.id),
        ),
      )
  }
  return result
}
