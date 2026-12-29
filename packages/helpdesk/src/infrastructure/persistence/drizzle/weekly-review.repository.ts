import {
  MAX_WEEKLY_ITEMS,
  type TeamPerson,
  type WeeklyAgreementState,
  type WeeklyAgreementView,
  type WeeklyLearningView,
} from '@sistemazero/core/team-operations'
import { and, asc, count, eq, lt, sql } from 'drizzle-orm'
import type {
  ClosedWeek,
  WeeklyReviewRepository,
} from '../../../domain/ports/weekly-review-repository.port'
import type { Database } from './db'
import { weeklyAgreements, weeklyLearnings, weeklyReviews } from './schema'

function toAgreement(row: typeof weeklyAgreements.$inferSelect): WeeklyAgreementView {
  return {
    id: row.id,
    weekStart: row.weekStart,
    text: row.text,
    owner: { userId: row.ownerUserId, name: row.ownerName },
    dueOn: row.dueOn,
    state: row.state,
    createdBy: { userId: row.createdBy, name: row.createdByName },
    createdAt: row.createdAt.toISOString(),
    updatedBy: { userId: row.updatedBy, name: row.updatedByName },
    updatedAt: row.updatedAt.toISOString(),
  }
}

function toLearning(row: typeof weeklyLearnings.$inferSelect): WeeklyLearningView {
  return {
    id: row.id,
    weekStart: row.weekStart,
    text: row.text,
    createdBy: { userId: row.createdBy, name: row.createdByName },
    createdAt: row.createdAt.toISOString(),
  }
}

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** A trava da semana: fechar e registrar um item da mesma semana passam um de cada vez. */
async function lockWeek(tx: Tx, weekStart: string): Promise<void> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`helpdesk.weekly_review:${weekStart}`}, 0))`,
  )
}

async function isClosed(tx: Tx, weekStart: string): Promise<boolean> {
  const [row] = await tx
    .select({ weekStart: weeklyReviews.weekStart })
    .from(weeklyReviews)
    .where(eq(weeklyReviews.weekStart, weekStart))
    .limit(1)
  return row !== undefined
}

export class DrizzleWeeklyReviewRepository implements WeeklyReviewRepository {
  constructor(private readonly db: Database) {}

  async closedWeek(weekStart: string): Promise<ClosedWeek | null> {
    const [row] = await this.db
      .select()
      .from(weeklyReviews)
      .where(eq(weeklyReviews.weekStart, weekStart))
      .limit(1)
    if (!row) return null
    return {
      weekStart: row.weekStart,
      signals: row.signals,
      closedBy: { userId: row.closedBy, name: row.closedByName },
      closedAt: row.closedAt.toISOString(),
    }
  }

  async closeWeek(week: ClosedWeek): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      await lockWeek(tx, week.weekStart)
      const rows = await tx
        .insert(weeklyReviews)
        .values({
          weekStart: week.weekStart,
          signals: week.signals,
          closedBy: week.closedBy.userId,
          closedByName: week.closedBy.name,
          closedAt: new Date(week.closedAt),
        })
        .onConflictDoNothing({ target: weeklyReviews.weekStart })
        .returning({ weekStart: weeklyReviews.weekStart })
      return rows.length > 0
    })
  }

  async agreementsOfWeek(weekStart: string): Promise<WeeklyAgreementView[]> {
    const rows = await this.db
      .select()
      .from(weeklyAgreements)
      .where(eq(weeklyAgreements.weekStart, weekStart))
      .orderBy(asc(weeklyAgreements.createdAt))
      .limit(MAX_WEEKLY_ITEMS)
    return rows.map(toAgreement)
  }

  async openAgreementsBefore(weekStart: string, limit: number): Promise<WeeklyAgreementView[]> {
    const rows = await this.db
      .select()
      .from(weeklyAgreements)
      .where(and(eq(weeklyAgreements.state, 'aberto'), lt(weeklyAgreements.weekStart, weekStart)))
      .orderBy(asc(weeklyAgreements.weekStart), asc(weeklyAgreements.createdAt))
      .limit(limit)
    return rows.map(toAgreement)
  }

  async getAgreement(id: string): Promise<WeeklyAgreementView | null> {
    const [row] = await this.db
      .select()
      .from(weeklyAgreements)
      .where(eq(weeklyAgreements.id, id))
      .limit(1)
    return row ? toAgreement(row) : null
  }

  async addAgreement(
    agreement: WeeklyAgreementView,
    max: number,
  ): Promise<'ok' | 'fechada' | 'cheia'> {
    return this.db.transaction(async (tx) => {
      await lockWeek(tx, agreement.weekStart)
      if (await isClosed(tx, agreement.weekStart)) return 'fechada'
      const [{ total } = { total: 0 }] = await tx
        .select({ total: count() })
        .from(weeklyAgreements)
        .where(eq(weeklyAgreements.weekStart, agreement.weekStart))
      if (total >= max) return 'cheia'
      await tx.insert(weeklyAgreements).values({
        id: agreement.id,
        weekStart: agreement.weekStart,
        text: agreement.text,
        ownerUserId: agreement.owner.userId,
        ownerName: agreement.owner.name,
        dueOn: agreement.dueOn,
        state: agreement.state,
        createdBy: agreement.createdBy.userId,
        createdByName: agreement.createdBy.name,
        createdAt: new Date(agreement.createdAt),
        updatedBy: agreement.updatedBy.userId,
        updatedByName: agreement.updatedBy.name,
        updatedAt: new Date(agreement.updatedAt),
      })
      return 'ok'
    })
  }

  async setAgreementState(
    id: string,
    state: WeeklyAgreementState,
    by: TeamPerson,
    at: string,
  ): Promise<WeeklyAgreementView | null> {
    const [row] = await this.db
      .update(weeklyAgreements)
      .set({ state, updatedBy: by.userId, updatedByName: by.name, updatedAt: new Date(at) })
      .where(eq(weeklyAgreements.id, id))
      .returning()
    return row ? toAgreement(row) : null
  }

  async learningsOfWeek(weekStart: string): Promise<WeeklyLearningView[]> {
    const rows = await this.db
      .select()
      .from(weeklyLearnings)
      .where(eq(weeklyLearnings.weekStart, weekStart))
      .orderBy(asc(weeklyLearnings.createdAt))
      .limit(MAX_WEEKLY_ITEMS)
    return rows.map(toLearning)
  }

  async addLearning(
    learning: WeeklyLearningView,
    max: number,
  ): Promise<'ok' | 'fechada' | 'cheia'> {
    return this.db.transaction(async (tx) => {
      await lockWeek(tx, learning.weekStart)
      if (await isClosed(tx, learning.weekStart)) return 'fechada'
      const [{ total } = { total: 0 }] = await tx
        .select({ total: count() })
        .from(weeklyLearnings)
        .where(eq(weeklyLearnings.weekStart, learning.weekStart))
      if (total >= max) return 'cheia'
      await tx.insert(weeklyLearnings).values({
        id: learning.id,
        weekStart: learning.weekStart,
        text: learning.text,
        createdBy: learning.createdBy.userId,
        createdByName: learning.createdBy.name,
        createdAt: new Date(learning.createdAt),
      })
      return 'ok'
    })
  }
}
