import type { ToolState } from '@sistemazero/core/course-tools'
import type { PlanCommand, PlanView } from '@sistemazero/core/course-tools/plan-commands'
import { ValidationError } from '@sistemazero/core/errors'
import { and, desc, eq, gte, lt, or, sql } from 'drizzle-orm'
import { changeState, withMap } from '../../../application/learning/course-tools'
import {
  initialPlan,
  localDay,
  monday,
  plusDays,
  runPlan,
} from '../../../application/learning/plan'
import { nextReminder } from '../../../application/learning/plan-reminder'
import type { Database } from './db'
import { readFamilyInterests } from './learning-activity-store'
import {
  adultPlanDays as days,
  adultCoursePlans as plans,
  adultCourseTools as tools,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export function planScope(accountId: string, courseId: string, childId: string) {
  return and(
    eq(plans.accountId, accountId),
    eq(plans.courseId, courseId),
    eq(plans.childId, childId),
  )
}

export function lockTools(tx: Transaction, accountId: string, courseId: string) {
  return tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${accountId + ':' + courseId},0))`,
  )
}

export async function executePlan(
  tx: Transaction,
  accountId: string,
  courseId: string,
  cmd: PlanCommand,
  at: Date,
  budget: () => Promise<void>,
  onProfile?: (answers: ToolState['children'][number]['answers']) => void,
): Promise<PlanView> {
  const childId = cmd.child
  const owner = { accountId, courseId, childId }
  const scope = planScope(accountId, courseId, childId)
  const account = and(eq(tools.accountId, accountId), eq(tools.courseId, courseId))
  const [record] = await tx.select({ state: tools.state }).from(tools).where(account)
  if (!record) throw new ValidationError('Escolha uma ficha.')
  const state: ToolState = record.state
  const map = await readFamilyInterests(
    tx,
    { subjectKind: 'adult_account', accountId, userId: accountId },
    courseId,
  )
  const child = withMap(state, map?.topics).children.find((c) => c.id === childId)
  if (!child) throw new ValidationError('Escolha uma ficha.')
  onProfile?.(child.answers)
  const uses =
    (state.mapOwner === undefined ? state.children[0]?.id : state.mapOwner) === child.id
      ? (map?.uses ?? 0)
      : 0
  await budget()
  const today = localDay(at)
  const [plan] = await tx
    .select({ revision: plans.revision, settings: plans.settings, lastSentAt: plans.lastSentAt })
    .from(plans)
    .where(scope)
    .for('update')
  const range = and(
    eq(days.accountId, accountId),
    eq(days.courseId, courseId),
    eq(days.childId, childId),
  )
  const start = monday(today)
  const previousWeek = plusDays(start, -7)
  const archive = cmd.operation === 'read' && cmd.archive
  const until = cmd.operation === 'read' && cmd.before && cmd.before < today ? cmd.before : today
  const rows = plan
    ? await tx
        .select({ entry: days.entry })
        .from(days)
        .where(
          and(
            range,
            or(
              gte(days.day, previousWeek),
              'date' in cmd
                ? eq(days.day, cmd.date)
                : cmd.operation === 'read' && cmd.ideas
                  ? eq(days.day, cmd.ideas.date)
                  : undefined,
            ),
          ),
        )
        .orderBy(days.day)
    : []
  const records =
    plan && archive
      ? await tx
          .select({ entry: days.entry })
          .from(days)
          .where(and(range, lt(days.day, until)))
          .orderBy(desc(days.day))
          .limit(36)
      : []
  const used = plan
    ? await tx
        .selectDistinct({ key: sql<string>`${days.entry}->>'key'` })
        .from(days)
        .where(and(range, lt(days.day, previousWeek)))
    : []
  const before = plan
    ? { ...plan, used: used.map((row) => row.key), days: rows.map((row) => row.entry) }
    : initialPlan(child)
  if (cmd.operation === 'deletePlan') {
    if (cmd.revision !== before.revision) throw new ValidationError('Abra o plano de novo.')
    await tx.delete(plans).where(scope)
    return runPlan(
      initialPlan(child),
      { action: 'plan', operation: 'read', child: childId },
      child,
      today,
      uses,
    )
  }
  const view = runPlan(before, cmd, child, today, uses)
  const end = plusDays(start, 7)
  const keep = (date: string) => date >= start && date < end
  const previous = new Map(before.days.map((d) => [d.date, d]))
  const changed = view.days.filter(
    (d) =>
      previous.get(d.date) !== d ||
      (cmd.operation === 'preview' && d.date >= today && d.date < end),
  )
  if (cmd.operation !== 'read' || changed.length || before.settings.made !== view.settings.made) {
    await budget()
    if (cmd.operation === 'saveWeek') {
      const data = {
        ...(!child.answers.assunto ? { assunto: view.settings.topics.slice(0, 3) } : {}),
        ...(!child.answers.exercitar && view.settings.skills.length
          ? { exercitar: view.settings.skills }
          : {}),
      }
      if (Object.keys(data).length) {
        const updated = changeState(
          state,
          { action: 'first', child: childId, data },
          at.toISOString(),
        )
        await tx.update(tools).set({ state: updated, updatedAt: at }).where(account)
      }
    }
    const revision = crypto.randomUUID()
    const values = {
      revision,
      settings: view.settings,
      updatedAt: at,
      reminderMinute: view.settings.reminder ?? null,
      nextReminderAt: nextReminder(view.settings, at, plan?.lastSentAt ?? null, view.days),
    }
    await tx
      .insert(plans)
      .values({ ...owner, ...values })
      .onConflictDoUpdate({ target: [plans.accountId, plans.courseId, plans.childId], set: values })
    if (cmd.operation === 'preview')
      await tx
        .delete(days)
        .where(view.settings.saved ? and(range, gte(days.day, today), lt(days.day, end)) : range)
    if (cmd.operation === 'deleteDay' || cmd.operation === 'result') {
      const after = new Set(view.days.map((d) => d.date))
      for (const [date, day] of previous)
        if (day.sourceDate === cmd.date && !after.has(date))
          await tx.delete(days).where(and(range, eq(days.day, date)))
    }
    if (cmd.operation === 'deleteDay')
      await tx.delete(days).where(and(range, eq(days.day, cmd.date)))
    if (changed.length)
      await tx
        .insert(days)
        .values(changed.map((entry) => ({ ...owner, day: entry.date, entry })))
        .onConflictDoUpdate({
          target: [days.accountId, days.courseId, days.childId, days.day],
          set: { entry: sql`excluded.entry` },
        })
    view.revision = revision
  }
  // A chave que revoga o consentimento é interna à fila de envio.
  const settings = { ...view.settings }
  delete settings.consent
  return {
    ...view,
    settings,
    days: view.days.filter((d) => keep(d.date)),
    archive: archive ? records.slice(0, 35).map((r) => r.entry) : undefined,
    more: records.length > 35,
  }
}
