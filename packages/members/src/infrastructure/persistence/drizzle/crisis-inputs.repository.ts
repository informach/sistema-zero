import {
  applyActivity,
  changeEntry,
  type Entry,
  type Inputs,
  readActivity,
} from '@sistemazero/core/course-tools/crises'
import { ValidationError } from '@sistemazero/core/errors'
import { and, eq } from 'drizzle-orm'
import type { Database } from './db'
import { lockTools } from './plan.repository'
import {
  adultCrisisProfiles as profiles,
  adultCrisisEntries as records,
  adultCourseTools as tools,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
interface Owner {
  accountId: string
  courseId: string
  childId: string
}
type Update =
  | { kind: 'activity'; lessonId: string; answer: unknown }
  | { kind: 'entry'; id: string; replacement: Entry | null; revision: string }
// Internal to an authorized learning transaction. Activities can import before tool release.
// Only return the revision, never the child's journal, to the activity.
export async function recordInput(tx: Transaction, owner: Owner, cmd: Update, at: Date) {
  const { accountId, courseId, childId } = owner
  await lockTools(tx, accountId, courseId)
  const [course] = await tx
    .select({ state: tools.state })
    .from(tools)
    .where(and(eq(tools.accountId, accountId), eq(tools.courseId, courseId)))
  if (!course?.state.children.some((child) => child.id === childId))
    throw new ValidationError('Escolha uma ficha.')
  const [current] = await tx
    .select({ settings: profiles.settings, revision: profiles.revision })
    .from(profiles)
    .where(
      and(
        eq(profiles.accountId, accountId),
        eq(profiles.courseId, courseId),
        eq(profiles.childId, childId),
      ),
    )
  if (cmd.kind === 'entry' && current?.revision !== cmd.revision)
    throw new ValidationError('Abra o diário de novo.')
  const id = cmd.kind === 'entry' ? cmd.id : current?.settings.firstEntry?.id
  const scope = and(
    eq(records.accountId, accountId),
    eq(records.courseId, courseId),
    eq(records.childId, childId),
    id ? eq(records.id, id) : undefined,
  )
  const rows = id ? await tx.select({ entry: records.entry }).from(records).where(scope) : []
  const state: Inputs = { ...current?.settings, entries: rows.map((r) => r.entry) }
  const next =
    cmd.kind === 'entry'
      ? changeEntry(state, cmd.id, cmd.replacement)
      : applyActivity(state, cmd.lessonId, readActivity(cmd.answer))
  if (next === state) return current?.revision ?? null
  const { entries, ...settings } = next
  const revision = crypto.randomUUID()
  const values = { revision, settings, updatedAt: at }
  await tx
    .insert(profiles)
    .values({ ...owner, ...values })
    .onConflictDoUpdate({
      target: [profiles.accountId, profiles.courseId, profiles.childId],
      set: values,
    })
  const entry = entries[0]
  if (entry && entry !== state.entries[0]) {
    await tx
      .insert(records)
      .values({ ...owner, id: entry.id, entry })
      .onConflictDoUpdate({
        target: [records.accountId, records.courseId, records.childId, records.id],
        set: { entry },
      })
  } else if (!entry && id && cmd.kind === 'entry') await tx.delete(records).where(scope)
  return revision
}
