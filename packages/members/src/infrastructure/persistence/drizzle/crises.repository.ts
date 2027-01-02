import { createHash, randomBytes } from 'node:crypto'
import {
  type CrisisCommand,
  type CrisisState,
  emptyCrisis,
  reminderAt,
  updateCrisis,
} from '@sistemazero/core/course-tools/crises'
import { ValidationError } from '@sistemazero/core/errors'
import { and, eq, inArray } from 'drizzle-orm'
import type { Database } from './db'
import {
  adultCrisisPhotos as photos,
  adultCrisisProfiles as profiles,
  adultCrisisEntries as records,
  adultCrisisReminders as reminders,
  adultCourseTools as tools,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export async function executeCrisis(
  tx: Tx,
  accountId: string,
  courseId: string,
  cmd: CrisisCommand,
  at: Date,
) {
  const childId = cmd.child,
    owner = { accountId, courseId, childId }
  const scope = (t: typeof profiles | typeof records | typeof reminders | typeof photos) =>
    and(eq(t.accountId, accountId), eq(t.courseId, courseId), eq(t.childId, childId))
  const [course] = await tx
    .select({ state: tools.state })
    .from(tools)
    .where(and(eq(tools.accountId, accountId), eq(tools.courseId, courseId)))
  const child = course?.state.children.find((c) => c.id === childId)
  if (!child?.answers.nome || child.answers.idade === undefined)
    throw new ValidationError('Confira a ficha.')
  const [p] = await tx.select().from(profiles).where(scope(profiles))
  const diary = cmd.tool === 'diario'
  const rows = diary
    ? await tx.select({ entry: records.entry }).from(records).where(scope(records))
    : []
  const state: CrisisState = {
    ...emptyCrisis(at.getTime()),
    ...p?.settings,
    revision: p?.revision ?? null,
    person: p?.person ?? undefined,
    entries: rows.map((r) => r.entry),
    routine: p?.routine ?? undefined,
    trial: p?.trial ?? undefined,
    agreement: p?.agreement ?? undefined,
    shared: !!p?.shareDigest && !p.disabledAt,
  }
  let next: CrisisState
  try {
    next = updateCrisis(state, cmd, at.getTime())
  } catch {
    throw new ValidationError('Abra a ferramenta de novo e confira o que ficou guardado.')
  }
  const { revision, person, entries, trial, routine, agreement, shared, now, ...settings } = next
  const e = cmd.edit
  let token: string | undefined
  if (e.op !== 'read' && revision) {
    const values = {
      revision,
      settings,
      person,
      trial: trial ?? null,
      routine: routine ?? null,
      agreement: agreement ?? null,
      updatedAt: at,
    }
    await tx
      .insert(profiles)
      .values({ ...owner, ...values })
      .onConflictDoUpdate({
        target: [profiles.accountId, profiles.courseId, profiles.childId],
        set: values,
      })
    if (e.op === 'save')
      await tx
        .insert(records)
        .values({ ...owner, id: e.entry.id, entry: e.entry })
        .onConflictDoUpdate({
          target: [records.accountId, records.courseId, records.childId, records.id],
          set: { entry: e.entry },
        })
    if (e.op === 'delete') await tx.delete(records).where(and(scope(records), eq(records.id, e.id)))
    if (e.op === 'erase') {
      if (diary) await tx.delete(records).where(scope(records))
      if (cmd.tool === 'agora') await tx.delete(photos).where(scope(photos))
      if (cmd.tool === 'hora')
        await tx
          .update(profiles)
          .set({ shareDigest: null, sharedAt: null, disabledAt: null })
          .where(scope(profiles))
    }
    if (e.op === 'share') {
      token = randomBytes(32).toString('base64url')
      await tx
        .update(profiles)
        .set({
          shareDigest: createHash('sha256').update(token).digest('hex'),
          sharedAt: at,
          disabledAt: null,
        })
        .where(scope(profiles))
    }
    if (e.op === 'revoke')
      await tx.update(profiles).set({ shareDigest: null, disabledAt: at }).where(scope(profiles))
    if (e.op === 'erase' && cmd.tool !== 'agora')
      await tx
        .delete(reminders)
        .where(
          and(
            scope(reminders),
            inArray(reminders.kind, diary ? ['trial', 'appointment'] : ['evening']),
          ),
        )
    if (e.op === 'stopTrial' || e.op === 'trial')
      await tx.delete(reminders).where(and(scope(reminders), eq(reminders.kind, 'trial')))
    if (e.op === 'save' && !e.entry.success)
      await tx.delete(reminders).where(and(scope(reminders), eq(reminders.kind, 'evening')))
    if (e.op === 'appointment' || e.op === 'evening' || (e.op === 'trial' && e.remind)) {
      const sendAt = reminderAt(e.op, now)
      await tx
        .insert(reminders)
        .values({ ...owner, kind: e.op, sendAt })
        .onConflictDoUpdate({
          target: [reminders.accountId, reminders.courseId, reminders.childId, reminders.kind],
          set: { sendAt },
        })
    }
  }
  const common = { revision, person, now }
  if (diary) return { ...common, entries, trial, method: settings.method }
  if (cmd.tool === 'agora') return { ...common, entries: [], routine, wait: settings.wait }
  return {
    ...common,
    entries: [],
    agreement: {
      ...agreement,
      help: settings.help,
      signs: settings.signs,
      method: settings.method,
      request: settings.request,
    },
    shared,
    token,
  }
}
