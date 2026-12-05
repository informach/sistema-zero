import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import type {
  ActivitySuggestionRecord,
  NewActivitySuggestion,
} from '../../../domain/activity-suggestions/suggestion'
import type { ActivitySuggestionStore } from '../../../domain/ports/activity-suggestions.port'
import type { Database } from './db'
import { activitySuggestions } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Row = typeof activitySuggestions.$inferSelect

/** "Para fazer" e a lista do responsável mostram no máximo isto por criança. */
const OPEN_LIMIT = 200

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

  async find(id: string) {
    const [row] = await this.db
      .select()
      .from(activitySuggestions)
      .where(eq(activitySuggestions.id, id))
      .limit(1)
    return row ? toRecord(row) : null
  }

  async openForProfile(profileId: string) {
    const rows = await this.db
      .select()
      .from(activitySuggestions)
      .where(
        and(eq(activitySuggestions.profileId, profileId), eq(activitySuggestions.state, 'open')),
      )
      .orderBy(desc(activitySuggestions.createdAt), asc(activitySuggestions.id))
      .limit(OPEN_LIMIT)
    return rows.map(toRecord)
  }
}
