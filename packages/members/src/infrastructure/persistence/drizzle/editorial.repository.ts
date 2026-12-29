import {
  type ContentRolesView,
  type ContentRoleTarget,
  type EditorialItemInput,
  type EditorialItemPatch,
  type EditorialItemView,
  type EditorialTargetKind,
  FINAL_REVIEW_CHECK,
  qualificationState,
} from '@sistemazero/core/editorial'
import { and, asc, desc, eq, gte, inArray, ne, or, sql } from 'drizzle-orm'
import {
  EditorialError,
  finalReviewNeedsAuthor,
  finalReviewSamePerson,
  notQualified,
} from '../../../domain/editorial/editorial.errors'
import type {
  EditorialListResult,
  EditorialPerson,
  EditorialRepository,
  EditorialTargetStatus,
} from '../../../domain/ports/editorial-repository.port'
import type { Database } from './db'
import { contentRoles, editorialChecks, editorialItems } from './editorial.schema'
import { lockEditorialTargets } from './editorial-publication-transaction'
import { activities, activityLibraries, courses, lessons } from './schema'

type ItemRow = typeof editorialItems.$inferSelect
type CheckRow = typeof editorialChecks.$inferSelect
type Executor = Pick<Database, 'select' | 'update' | 'insert' | 'delete'>

function person(userId: string | null, name: string | null): EditorialPerson | null {
  return userId && name ? { userId, name } : null
}

function toView(row: ItemRow, checks: readonly CheckRow[]): EditorialItemView {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    stage: row.stage,
    audience: row.audience,
    target:
      row.targetKind && row.targetId
        ? { kind: row.targetKind, id: row.targetId, parentId: row.targetParentId }
        : null,
    author: person(row.authorUserId, row.authorName),
    reviewer: person(row.reviewerUserId, row.reviewerName),
    dueOn: row.dueOn,
    origin: row.origin,
    notes: row.notes,
    checks: checks
      .filter((check) => check.itemId === row.id)
      .sort((a, b) => a.doneAt.getTime() - b.doneAt.getTime())
      .map((check) => ({
        key: check.checkKey,
        doneBy: { userId: check.doneByUserId, name: check.doneByName },
        doneAt: check.doneAt.toISOString(),
        note: check.note,
      })),
    version: row.version,
    createdBy: { userId: row.createdByUserId, name: row.createdByName },
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt?.toISOString() ?? null,
  }
}

/** Campos de pessoa e alvo do contrato para as colunas; `undefined` não mexe na coluna. */
function columnsOf(input: Partial<EditorialItemInput>) {
  return {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.audience !== undefined ? { audience: input.audience } : {}),
    ...(input.target !== undefined
      ? {
          targetKind: input.target?.kind ?? null,
          targetId: input.target?.id ?? null,
          targetParentId: input.target?.parentId ?? null,
        }
      : {}),
    ...(input.author !== undefined
      ? { authorUserId: input.author?.userId ?? null, authorName: input.author?.name ?? null }
      : {}),
    ...(input.reviewer !== undefined
      ? {
          reviewerUserId: input.reviewer?.userId ?? null,
          reviewerName: input.reviewer?.name ?? null,
        }
      : {}),
    ...(input.dueOn !== undefined ? { dueOn: input.dueOn } : {}),
    ...(input.origin !== undefined ? { origin: input.origin } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
  }
}

export class DrizzleEditorialRepository implements EditorialRepository {
  constructor(private readonly db: Database) {}

  private async withChecks(
    executor: Executor,
    rows: readonly ItemRow[],
  ): Promise<EditorialItemView[]> {
    if (rows.length === 0) return []
    const checks = await executor
      .select()
      .from(editorialChecks)
      .where(
        inArray(
          editorialChecks.itemId,
          rows.map((row) => row.id),
        ),
      )
    return rows.map((row) => toView(row, checks))
  }

  private async one(executor: Executor, id: string): Promise<EditorialItemView | null> {
    const rows = await executor.select().from(editorialItems).where(eq(editorialItems.id, id))
    return (await this.withChecks(executor, rows))[0] ?? null
  }

  async list(input: {
    publishedSince: Date
    limit: number
    courseIds?: readonly string[] | null
  }): Promise<EditorialListResult> {
    const courseIds = input.courseIds ?? null
    if (courseIds !== null && courseIds.length === 0) return { items: [], capped: false }
    const rows = await this.db
      .select()
      .from(editorialItems)
      .where(
        and(
          or(
            ne(editorialItems.stage, 'publicado'),
            gte(editorialItems.publishedAt, input.publishedSince),
          ),
          courseIds === null
            ? undefined
            : or(
                and(
                  eq(editorialItems.targetKind, 'course'),
                  inArray(editorialItems.targetId, [...courseIds]),
                ),
                and(
                  eq(editorialItems.targetKind, 'lesson'),
                  inArray(editorialItems.targetParentId, [...courseIds]),
                ),
              ),
        ),
      )
      .orderBy(desc(editorialItems.updatedAt), asc(editorialItems.id))
      .limit(input.limit + 1)
    const capped = rows.length > input.limit
    return { items: await this.withChecks(this.db, rows.slice(0, input.limit)), capped }
  }

  get(id: string): Promise<EditorialItemView | null> {
    return this.one(this.db, id)
  }

  async create(
    input: EditorialItemInput,
    createdBy: EditorialPerson,
    now: Date,
    id?: string,
  ): Promise<EditorialItemView> {
    return this.db.transaction(async (tx) => {
      await lockEditorialTargets(tx, [input.target])
      if (id) {
        await tx
          .insert(editorialItems)
          .values({
            id,
            kind: input.kind,
            title: input.title,
            ...columnsOf(input),
            createdByUserId: createdBy.userId,
            createdByName: createdBy.name,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({ target: editorialItems.id })
        const existing = await this.one(tx, id)
        if (!existing) throw new Error('editorial item idempotent insert lost')
        return existing
      }
      const [row] = await tx
        .insert(editorialItems)
        .values({
          kind: input.kind,
          title: input.title,
          ...columnsOf(input),
          createdByUserId: createdBy.userId,
          createdByName: createdBy.name,
          createdAt: now,
          updatedAt: now,
        })
        .returning()
      if (!row) throw new Error('editorial item insert returned no row')
      return toView(row, [])
    })
  }

  update(
    id: string,
    patch: EditorialItemPatch,
    options: { now: Date },
  ): Promise<EditorialItemView | null> {
    const { version, stage, ...fields } = patch
    return this.db.transaction(async (tx) => {
      const [peek] = await tx.select().from(editorialItems).where(eq(editorialItems.id, id))
      if (!peek) return null
      const oldTarget =
        peek.targetKind && peek.targetId ? { kind: peek.targetKind, id: peek.targetId } : null
      await lockEditorialTargets(tx, [oldTarget, fields.target])

      const [row] = await tx
        .select()
        .from(editorialItems)
        .where(
          and(
            eq(editorialItems.id, id),
            eq(editorialItems.version, version),
            ne(editorialItems.stage, 'publicado'),
          ),
        )
        .for('update')
      if (!row) return null
      const retargeted =
        fields.target !== undefined &&
        ((fields.target?.kind ?? null) !== row.targetKind ||
          (fields.target?.id ?? null) !== row.targetId ||
          (fields.target?.parentId ?? null) !== row.targetParentId)
      if (retargeted) await tx.delete(editorialChecks).where(eq(editorialChecks.itemId, id))
      else if (fields.author !== undefined) {
        await tx
          .delete(editorialChecks)
          .where(
            and(
              eq(editorialChecks.itemId, id),
              eq(editorialChecks.checkKey, FINAL_REVIEW_CHECK),
              fields.author ? eq(editorialChecks.doneByUserId, fields.author.userId) : undefined,
            ),
          )
      }
      const publishing = stage === 'publicado'
      if (publishing) {
        const checks = await tx
          .select({ key: editorialChecks.checkKey })
          .from(editorialChecks)
          .where(eq(editorialChecks.itemId, id))
        const state = qualificationState(row.kind, checks)
        if (!state.complete) throw notQualified(state.missing.map((check) => check.label))
        const target =
          fields.target === undefined
            ? row.targetKind && row.targetId
              ? { kind: row.targetKind, id: row.targetId }
              : null
            : fields.target
        if (target && !(await new DrizzleEditorialTargetStatus(tx).isLive(target.kind, target.id)))
          throw new EditorialError(
            'EDITORIAL_INPUT_INVALID',
            'Este conteúdo ainda não está no ar: publique pelo editor dele, e a Publicação fecha o item sozinha.',
          )
      }
      await tx
        .update(editorialItems)
        .set({
          ...columnsOf(fields),
          ...(stage !== undefined ? { stage } : {}),
          ...(publishing ? { publishedAt: options.now } : {}),
          version: sql`${editorialItems.version} + 1`,
          updatedAt: options.now,
        })
        .where(eq(editorialItems.id, id))
      return this.one(tx, id)
    })
  }

  setCheck(
    id: string,
    key: string,
    value: { done: true; by: EditorialPerson; note: string | null } | { done: false },
    now: Date,
    options: { allowPublished?: boolean } = {},
  ): Promise<EditorialItemView | null> {
    return this.db.transaction(async (tx) => {
      const [peek] = await tx.select().from(editorialItems).where(eq(editorialItems.id, id))
      if (!peek) return null
      await lockEditorialTargets(tx, [
        peek.targetKind && peek.targetId ? { kind: peek.targetKind, id: peek.targetId } : null,
      ])

      // Trava o item: troca de quem fez e marcação da revisão final não se cruzam.
      const [open] = await tx
        .select()
        .from(editorialItems)
        .where(
          options.allowPublished
            ? eq(editorialItems.id, id)
            : and(eq(editorialItems.id, id), ne(editorialItems.stage, 'publicado')),
        )
        .for('update')
      if (!open || open.targetKind !== peek.targetKind || open.targetId !== peek.targetId)
        return null
      if (value.done && key === FINAL_REVIEW_CHECK) {
        if (!open.authorUserId) throw finalReviewNeedsAuthor()
        if (open.authorUserId === value.by.userId) throw finalReviewSamePerson()
      }
      if (value.done)
        await tx
          .insert(editorialChecks)
          .values({
            itemId: id,
            checkKey: key,
            doneByUserId: value.by.userId,
            doneByName: value.by.name,
            doneAt: now,
            note: value.note,
          })
          .onConflictDoUpdate({
            target: [editorialChecks.itemId, editorialChecks.checkKey],
            set: {
              doneByUserId: value.by.userId,
              doneByName: value.by.name,
              doneAt: now,
              note: value.note,
            },
          })
      else
        await tx
          .delete(editorialChecks)
          .where(and(eq(editorialChecks.itemId, id), eq(editorialChecks.checkKey, key)))
      await tx.update(editorialItems).set({ updatedAt: now }).where(eq(editorialItems.id, id))
      return this.one(tx, id)
    })
  }

  async openByTarget(kind: EditorialTargetKind, id: string): Promise<EditorialItemView[]> {
    const rows = await this.db
      .select()
      .from(editorialItems)
      .where(
        and(
          eq(editorialItems.targetKind, kind),
          eq(editorialItems.targetId, id),
          ne(editorialItems.stage, 'publicado'),
        ),
      )
      .orderBy(asc(editorialItems.createdAt))
    return this.withChecks(this.db, rows)
  }

  async contentRoles(kind: ContentRoleTarget, id: string): Promise<ContentRolesView> {
    return this.readRoles(this.db, kind, id)
  }

  private async readRoles(
    executor: Executor,
    kind: ContentRoleTarget,
    id: string,
  ): Promise<ContentRolesView> {
    const rows = await executor
      .select()
      .from(contentRoles)
      .where(and(eq(contentRoles.targetKind, kind), eq(contentRoles.targetId, id)))
      .orderBy(asc(contentRoles.role), asc(contentRoles.userName), asc(contentRoles.userId))
    return {
      targetKind: kind,
      targetId: id,
      roles: rows.map((row) => ({
        person: { userId: row.userId, name: row.userName },
        role: row.role,
      })),
    }
  }

  replaceContentRoles(
    input: ContentRolesView,
    assignedBy: string,
    now: Date,
  ): Promise<ContentRolesView> {
    return this.db.transaction(async (tx) => {
      await tx
        .delete(contentRoles)
        .where(
          and(
            eq(contentRoles.targetKind, input.targetKind),
            eq(contentRoles.targetId, input.targetId),
          ),
        )
      if (input.roles.length > 0)
        await tx.insert(contentRoles).values(
          input.roles.map((entry) => ({
            targetKind: input.targetKind,
            targetId: input.targetId,
            userId: entry.person.userId,
            userName: entry.person.name,
            role: entry.role,
            assignedByUserId: assignedBy,
            assignedAt: now,
          })),
        )
      return this.readRoles(tx, input.targetKind, input.targetId)
    })
  }
}

/** O conteúdo real está no ar? Lê só o estado de publicação de cada tabela dona. */
export class DrizzleEditorialTargetStatus implements EditorialTargetStatus {
  constructor(private readonly db: Pick<Database, 'select'>) {}

  async isLive(kind: EditorialTargetKind, id: string): Promise<boolean> {
    switch (kind) {
      case 'course': {
        const [row] = await this.db
          .select({ status: courses.status })
          .from(courses)
          .where(eq(courses.id, id))
        return row?.status === 'published'
      }
      case 'lesson': {
        const [row] = await this.db
          .select({ published: lessons.isPublished })
          .from(lessons)
          .where(eq(lessons.id, id))
        return row?.published === true
      }
      case 'library': {
        const [row] = await this.db
          .select({ state: activityLibraries.state })
          .from(activityLibraries)
          .where(eq(activityLibraries.id, id))
        return row?.state === 'published'
      }
      case 'activity': {
        const [row] = await this.db
          .select({ revision: activities.currentRevisionId })
          .from(activities)
          .where(eq(activities.id, id))
        return Boolean(row?.revision)
      }
    }
  }
}
