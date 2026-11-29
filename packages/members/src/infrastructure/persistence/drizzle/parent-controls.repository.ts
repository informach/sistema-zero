import {
  DEFAULT_PARENT_CONTROLS,
  type ParentControls,
  type ParentControlsPatch,
} from '@sistemazero/core/parent-controls'
import { and, eq } from 'drizzle-orm'
import type {
  ParentControlsOwner,
  ParentControlsRepository,
} from '../../../domain/ports/parent-controls-repository.port'
import type { Database } from './db'
import { kidsJourneyEarned, parentControls } from './schema'

type Row = typeof parentControls.$inferSelect

function toControls(row: Row): ParentControls {
  return {
    aiChat: row.aiChat,
    streak: row.streak,
    clube: row.clube,
    ranking: row.ranking,
    dailyLimitMinutes: row.dailyLimitMinutes,
    limitWarning: row.limitWarning,
  }
}

export class DrizzleParentControlsRepository implements ParentControlsRepository {
  constructor(private readonly db: Database) {}

  async get(userId: string) {
    const [row] = await this.db
      .select()
      .from(parentControls)
      .where(eq(parentControls.userId, userId))
      .limit(1)
    return row ? toControls(row) : null
  }

  async isKidsProfileOf(userId: string, accountId: string) {
    const [row] = await this.db
      .select({ userId: kidsJourneyEarned.userId })
      .from(kidsJourneyEarned)
      .where(and(eq(kidsJourneyEarned.userId, userId), eq(kidsJourneyEarned.accountId, accountId)))
      .limit(1)
    return Boolean(row)
  }

  async save(owner: ParentControlsOwner, patch: ParentControlsPatch, updatedBy: string, now: Date) {
    // Uma instrução só: na primeira vez grava o padrão com o pedido por cima; depois muda só as
    // colunas pedidas. `setWhere` impede tocar a linha se ela fosse de outra conta.
    const [row] = await this.db
      .insert(parentControls)
      .values({
        ...owner,
        ...DEFAULT_PARENT_CONTROLS,
        ...patch,
        updatedBy,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: parentControls.userId,
        set: { ...patch, updatedBy, updatedAt: now },
        setWhere: eq(parentControls.accountId, owner.accountId),
      })
      .returning()
    return row ? toControls(row) : null
  }
}
