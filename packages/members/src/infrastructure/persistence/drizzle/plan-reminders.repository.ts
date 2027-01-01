import type { ToolState } from '@sistemazero/core/course-tools'
import { asc, lte } from 'drizzle-orm'
import { localDay } from '../../../application/learning/plan'
import {
  nextReminder,
  type Pending,
  type ReminderQueue,
  SkipReminder,
  shouldSend,
} from '../../../application/learning/plan-reminder'
import { resolveGrants } from './course-tool-grants'
import type { Database } from './db'
import { executePlan, lockTools, planScope } from './plan.repository'
import { adultCoursePlans as plans } from './schema'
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
      return rows.flatMap((r) => (r.due ? [{ ...r, due: r.due }] : []))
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
