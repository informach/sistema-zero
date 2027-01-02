import type { ToolState } from '@sistemazero/core/course-tools'
import { and, asc, eq, lte, sql } from 'drizzle-orm'
import { localDay } from '../../../application/learning/plan'
import {
  nextReminder,
  type Pending,
  type ReminderQueue,
  SkipReminder,
  shouldSend,
  weekEligible,
} from '../../../application/learning/plan-reminder'
import { resolveGrants } from './course-tool-grants'
import type { Database } from './db'
import { executePlan, lockTools, planScope } from './plan.repository'
import { adultCoursePlans as plans, adultCourseTools as tools } from './schema'
export function reminderQueue(db: Database): ReminderQueue {
  return {
    async due(at) {
      const rows = await db
        .select({
          accountId: plans.accountId,
          childId: plans.childId,
          courseId: plans.courseId,
          due: plans.nextReminderAt,
        })
        .from(plans)
        .where(lte(plans.nextReminderAt, at))
        .orderBy(asc(plans.nextReminderAt))
        .limit(200)
      const due: Pending[] = rows.flatMap((r) => (r.due ? [{ ...r, due: r.due }] : []))
      const pending = await db
        .select({
          accountId: tools.accountId,
          courseId: tools.courseId,
          childId: sql<string>`state#>>'{reflection,child}'`,
          iso: sql<string>`state#>>'{reflection,due}'`,
        })
        .from(tools)
        .where(sql`state#>>'{reflection,due}' between ${new Date(at.getTime() - 259200000).toISOString()} and ${at.toISOString()}
        and state#>>'{reflection,child}' is not null and state#>>'{reflection,consent}' is not null
        and state#>>'{reflection,week}' is null and state#>>'{reflection,sent}' is null`)
        .orderBy(sql`state#>>'{reflection,due}'`)
        .limit(100)
      for (const { accountId, courseId, childId, iso } of pending)
        due.push({ accountId, courseId, childId, due: new Date(iso), weekly: true })
      return due
    },
    async attemptWeek(candidate, clock, deliver) {
      const { accountId, courseId, childId, due } = candidate
      await db.transaction(async (tx) => {
        await lockTools(tx, accountId, courseId)
        const where = and(eq(tools.accountId, accountId), eq(tools.courseId, courseId))
        const [row] = await tx.select({ state: tools.state }).from(tools).where(where).for('update')
        const r = row?.state.reflection
        if (
          !row ||
          !r?.consent ||
          r.sent ||
          r.week !== undefined ||
          r.child !== childId ||
          r.due !== due.toISOString() ||
          !weekEligible(due, clock())
        )
          return
        const child = row.state.children.find((c) => c.id === childId)
        if (child && (await resolveGrants(tx, accountId, courseId, clock())).includes('plano')) {
          try {
            await deliver(r.consent, child.answers)
          } catch (e) {
            if (!(e instanceof SkipReminder)) throw e
          }
        }
        r.sent = true
        await tx.update(tools).set({ state: row.state, updatedAt: clock() }).where(where)
      })
    },
    async attempt(candidate: Pending, clock, deliver) {
      const { accountId, courseId, childId, due } = candidate
      const scope = planScope(accountId, courseId, childId)
      await db.transaction(async (tx) => {
        await lockTools(tx, accountId, courseId)
        const [plan] = await tx.select().from(plans).where(scope).for('update')
        if (!plan?.settings.consent || plan.nextReminderAt?.getTime() !== due.getTime()) return
        const at = clock()
        const grant = await resolveGrants(tx, accountId, courseId, at)
        const active = grant.includes('plano')
        const settings = plan.settings
        const day = localDay(at)
        if (!active || day !== localDay(due) || at.getTime() - due.getTime() > 7200000) {
          await tx
            .update(plans)
            .set({
              nextReminderAt: nextReminder(
                settings,
                new Date(Math.max(due.getTime() + 7200001, at.getTime())),
                plan.lastSentAt,
              ),
            })
            .where(scope)
          return
        }
        let profile: import('@sistemazero/core/course-tools').Child['answers'] | undefined
        const view = await executePlan(
          tx,
          accountId,
          courseId,
          { action: 'plan', child: childId, operation: 'read' },
          at,
          async () => {},
          (answers) => {
            profile = answers
          },
        )
        const item = view.days.find((d) => d.date === day)
        let last = plan.lastSentAt
        if (item && shouldSend(due, last, settings, item, clock())) {
          try {
            if (!profile) throw new Error('Ficha ausente')
            await deliver(item, plan.settings.consent, profile)
            last = clock()
          } catch (error) {
            if (!(error instanceof SkipReminder)) throw error
          }
        }
        await tx
          .update(plans)
          .set({
            lastSentAt: last,
            nextReminderAt: nextReminder(
              settings,
              new Date(Math.max(due.getTime() + 7200001, clock().getTime())),
              last,
              view.days,
            ),
          })
          .where(scope)
      })
    },
    async unsubscribe(token) {
      await db.transaction(async (tx) => {
        const { accountId, courseId, childId } = token
        const scope = planScope(accountId, courseId, childId)
        await lockTools(tx, accountId, courseId)
        const where = and(eq(tools.accountId, accountId), eq(tools.courseId, courseId))
        const [row] = await tx.select({ state: tools.state }).from(tools).where(where).for('update')
        if (
          row?.state.reflection?.child === childId &&
          row.state.reflection.consent === token.consent
        ) {
          delete row.state.reflection.consent
          await tx.update(tools).set({ state: row.state, updatedAt: new Date() }).where(where)
          return
        }
        const [plan] = await tx
          .select({ settings: plans.settings })
          .from(plans)
          .where(scope)
          .for('update')
        if (!plan || plan.settings.consent !== token.consent) return
        const settings = { ...plan.settings }
        delete settings.reminder
        delete settings.consent
        await tx
          .update(plans)
          .set({
            settings,
            revision: crypto.randomUUID(),
            updatedAt: new Date(),
            reminderMinute: null,
            nextReminderAt: null,
          })
          .where(scope)
      })
    },
  }
}
