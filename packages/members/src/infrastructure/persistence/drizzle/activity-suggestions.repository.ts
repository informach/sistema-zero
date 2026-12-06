import {
  type ActivitySuggestionCursor,
  ActivitySuggestionCursorSchema,
  type ActivitySuggestionPageQuery,
} from '@sistemazero/core/activity-guidance'
import { ValidationError } from '@sistemazero/core/errors'
import { and, asc, desc, eq, getTableColumns, isNull, sql } from 'drizzle-orm'
import type {
  ActivitySuggestionRecord,
  NewActivitySuggestion,
} from '../../../domain/activity-suggestions/suggestion'
import type { ActivitySuggestionStore } from '../../../domain/ports/activity-suggestions.port'
import type { Database } from './db'
import { activitySuggestions } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Row = typeof activitySuggestions.$inferSelect

function toRecord(row: Row): ActivitySuggestionRecord {
  return {
    ...row,
    state: row.state === 'withdrawn' ? 'withdrawn' : 'open',
  }
}

/** Sugestões de atividade (bibliotecas no Família). Ver `ActivitySuggestionStore`. */
export class DrizzleActivitySuggestionRepository implements ActivitySuggestionStore<Tx> {
  constructor(private readonly db: Database) {}

  async openFor(tx: Tx, profileId: string, activityId: string, beforeSql: () => Promise<void>) {
    await beforeSql()
    const [row] = await tx
      .select()
      .from(activitySuggestions)
      .where(
        and(
          eq(activitySuggestions.profileId, profileId),
          eq(activitySuggestions.activityId, activityId),
          eq(activitySuggestions.state, 'open'),
        ),
      )
      .limit(1)
    return row ? toRecord(row) : null
  }

  async insert(tx: Tx, suggestion: NewActivitySuggestion, beforeSql: () => Promise<void>) {
    await beforeSql()
    const [row] = await tx
      .insert(activitySuggestions)
      .values({ ...suggestion, state: 'open' })
      .onConflictDoNothing()
      .returning()
    return row ? toRecord(row) : null
  }

  async withdraw(
    tx: Tx,
    id: string,
    byAccountId: string,
    at: Date,
    beforeSql: () => Promise<void>,
  ) {
    await beforeSql()
    await tx
      .update(activitySuggestions)
      .set({ state: 'withdrawn', withdrawnAt: at, withdrawnByAccountId: byAccountId })
      .where(
        and(
          eq(activitySuggestions.id, id),
          eq(activitySuggestions.state, 'open'),
          isNull(activitySuggestions.withdrawnAt),
        ),
      )
  }

  async find(
    id: string,
    executor: Database | Tx = this.db,
    beforeSql: () => Promise<void> = async () => {},
  ) {
    await beforeSql()
    const [row] = await executor
      .select()
      .from(activitySuggestions)
      .where(eq(activitySuggestions.id, id))
      .limit(1)
    return row ? toRecord(row) : null
  }

  async openPageForProfile(
    profileId: string,
    query: ActivitySuggestionPageQuery,
    executor: Tx,
    beforeSql: () => Promise<void>,
  ) {
    let cursor: ActivitySuggestionCursor | null = null
    if (query.after !== undefined) {
      try {
        cursor = ActivitySuggestionCursorSchema.parse(JSON.parse(query.after))
      } catch {
        throw new ValidationError('Página inválida. Abra a lista novamente.')
      }
      if (cursor.profileId !== profileId) throw new ValidationError('Página de outra criança.')
    }
    await beforeSql()
    const rows = await executor
      .select({
        ...getTableColumns(activitySuggestions),
        cursorCreatedAt: sql<string>`to_char(${activitySuggestions.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(activitySuggestions)
      .where(
        and(
          eq(activitySuggestions.profileId, profileId),
          eq(activitySuggestions.state, 'open'),
          cursor
            ? sql`(${activitySuggestions.createdAt}<${cursor.createdAt}::timestamptz or (${activitySuggestions.createdAt}=${cursor.createdAt}::timestamptz and ${activitySuggestions.id}>${cursor.id}::uuid))`
            : undefined,
        ),
      )
      .orderBy(desc(activitySuggestions.createdAt), asc(activitySuggestions.id))
      .limit(query.limit + 1)
    const visible = rows.slice(0, query.limit)
    const last = visible.at(-1)
    const hasMore = rows.length > query.limit
    return {
      items: visible.map(toRecord),
      hasMore,
      nextCursor:
        hasMore && last ? { profileId, createdAt: last.cursorCreatedAt, id: last.id } : null,
    }
  }
}
