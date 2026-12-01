import { and, desc, eq, lt, or, sql } from 'drizzle-orm'
import type { Database } from './db'
import { lessonEvidence } from './schema'

type Coordinates = { userId: string; accountId: string }
export async function readLearningEvidence(
  db: Pick<Database, 'select'>,
  owner: Coordinates,
  lessonId: string,
  beforeId?: string,
) {
  const scope = and(
    eq(lessonEvidence.userId, owner.userId),
    eq(lessonEvidence.accountId, owner.accountId),
    eq(lessonEvidence.lessonId, lessonId),
  )
  const [cursor] = beforeId
    ? await db
        // Preserve PostgreSQL microseconds when comparing the next page.
        .select({
          id: lessonEvidence.id,
          createdAt: sql<string>`${lessonEvidence.createdAt}::text`,
        })
        .from(lessonEvidence)
        .where(and(scope, eq(lessonEvidence.id, beforeId)))
        .limit(1)
    : []
  if (beforeId && !cursor) return []
  const rows = await db
    .select({
      id: lessonEvidence.id,
      kind: lessonEvidence.kind,
      blockId: lessonEvidence.blockId,
      sectionId: lessonEvidence.sectionId,
      revision: lessonEvidence.revision,
      createdAt: lessonEvidence.createdAt,
      payload: sql<unknown>`jsonb_build_object('sectionTitle', ${lessonEvidence.payload}->'sectionTitle', 'blockTitle', coalesce(${lessonEvidence.payload}->'definition'->'title', ${lessonEvidence.payload}->'definition'->'initialProject'->'name'), 'score', coalesce(${lessonEvidence.payload}->'score', ${lessonEvidence.payload}->'attempt'->'score'), 'passed', coalesce(${lessonEvidence.payload}->'passed', ${lessonEvidence.payload}->'attempt'->'passed'), 'results', ${lessonEvidence.payload}->'results', 'checks', ${lessonEvidence.payload}->'checks')`,
    })
    .from(lessonEvidence)
    .where(
      and(
        scope,
        cursor
          ? or(
              lt(lessonEvidence.createdAt, sql`${cursor.createdAt}::timestamptz`),
              and(
                eq(lessonEvidence.createdAt, sql`${cursor.createdAt}::timestamptz`),
                lt(lessonEvidence.id, cursor.id),
              ),
            )
          : undefined,
      ),
    )
    .orderBy(desc(lessonEvidence.createdAt), desc(lessonEvidence.id))
    .limit(101)
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))
}
export async function readLearningEvidenceItem(
  db: Pick<Database, 'select'>,
  owner: Coordinates,
  lessonId: string,
  id: string,
) {
  const [row] = await db
    .select({
      id: lessonEvidence.id,
      kind: lessonEvidence.kind,
      blockId: lessonEvidence.blockId,
      sectionId: lessonEvidence.sectionId,
      revision: lessonEvidence.revision,
      createdAt: lessonEvidence.createdAt,
      payload: lessonEvidence.payload,
    })
    .from(lessonEvidence)
    .where(
      and(
        eq(lessonEvidence.userId, owner.userId),
        eq(lessonEvidence.accountId, owner.accountId),
        eq(lessonEvidence.lessonId, lessonId),
        eq(lessonEvidence.id, id),
      ),
    )
    .limit(1)
  return row ? { ...row, createdAt: row.createdAt.toISOString() } : null
}
