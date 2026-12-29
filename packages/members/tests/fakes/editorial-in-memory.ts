import { randomUUID } from 'node:crypto'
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
import {
  finalReviewNeedsAuthor,
  finalReviewSamePerson,
  notQualified,
} from '../../src/domain/editorial/editorial.errors'
import type {
  EditorialListResult,
  EditorialPerson,
  EditorialRepository,
  EditorialTargetStatus,
} from '../../src/domain/ports/editorial-repository.port'

/** Repositório em memória da esteira, com as mesmas regras de versão e de item publicado. */
export class InMemoryEditorialRepository implements EditorialRepository {
  items: EditorialItemView[] = []
  roles: ContentRolesView[] = []

  private clone(item: EditorialItemView): EditorialItemView {
    return structuredClone(item)
  }

  async list(input: {
    publishedSince: Date
    limit: number
    courseIds?: readonly string[] | null
  }): Promise<EditorialListResult> {
    const courseIds = input.courseIds ?? null
    const courseOf = (item: (typeof this.items)[number]) =>
      item.target?.kind === 'course'
        ? item.target.id
        : item.target?.kind === 'lesson'
          ? item.target.parentId
          : null
    const visible = this.items
      .filter(
        (item) =>
          item.stage !== 'publicado' ||
          (item.publishedAt !== null && new Date(item.publishedAt) >= input.publishedSince),
      )
      .filter((item) => {
        if (courseIds === null) return true
        const course = courseOf(item)
        return course !== null && courseIds.includes(course)
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    return {
      items: visible.slice(0, input.limit).map((item) => this.clone(item)),
      capped: visible.length > input.limit,
    }
  }

  async get(id: string) {
    const item = this.items.find((candidate) => candidate.id === id)
    return item ? this.clone(item) : null
  }

  async create(input: EditorialItemInput, createdBy: EditorialPerson, now: Date, id?: string) {
    const existing = id ? this.items.find((candidate) => candidate.id === id) : undefined
    if (existing) return this.clone(existing)
    const item: EditorialItemView = {
      id: id ?? randomUUID(),
      kind: input.kind,
      title: input.title,
      stage: 'pauta',
      audience: input.audience,
      target: input.target,
      author: input.author,
      reviewer: input.reviewer,
      dueOn: input.dueOn,
      origin: input.origin,
      notes: input.notes,
      checks: [],
      version: 1,
      createdBy,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      publishedAt: null,
    }
    this.items.push(item)
    return this.clone(item)
  }

  async update(id: string, patch: EditorialItemPatch, options: { now: Date }) {
    const item = this.items.find((candidate) => candidate.id === id)
    if (!item || item.version !== patch.version || item.stage === 'publicado') return null
    const { version: _version, ...fields } = patch
    const author = fields.author
    const retargeted =
      fields.target !== undefined &&
      ((fields.target?.kind ?? null) !== (item.target?.kind ?? null) ||
        (fields.target?.id ?? null) !== (item.target?.id ?? null) ||
        (fields.target?.parentId ?? null) !== (item.target?.parentId ?? null))
    const checks = retargeted
      ? []
      : fields.author === undefined
        ? item.checks
        : item.checks.filter(
            (check) =>
              check.key !== FINAL_REVIEW_CHECK ||
              (author !== null && check.doneBy.userId !== author?.userId),
          )
    if (fields.stage === 'publicado') {
      const state = qualificationState(item.kind, checks)
      if (!state.complete) throw notQualified(state.missing.map((check) => check.label))
      item.publishedAt = options.now.toISOString()
    }
    for (const [key, value] of Object.entries(fields))
      if (value !== undefined) (item as unknown as Record<string, unknown>)[key] = value
    item.checks = checks
    item.version += 1
    item.updatedAt = options.now.toISOString()
    return this.clone(item)
  }

  async setCheck(
    id: string,
    key: string,
    value: { done: true; by: EditorialPerson; note: string | null } | { done: false },
    now: Date,
    options: { allowPublished?: boolean } = {},
  ) {
    const item = this.items.find((candidate) => candidate.id === id)
    if (!item || (item.stage === 'publicado' && !options.allowPublished)) return null
    if (value.done && key === FINAL_REVIEW_CHECK) {
      if (!item.author) throw finalReviewNeedsAuthor()
      if (item.author.userId === value.by.userId) throw finalReviewSamePerson()
    }
    item.checks = item.checks.filter((check) => check.key !== key)
    if (value.done)
      item.checks.push({ key, doneBy: value.by, doneAt: now.toISOString(), note: value.note })
    item.updatedAt = now.toISOString()
    return this.clone(item)
  }

  async openByTarget(kind: EditorialTargetKind, id: string) {
    return this.items
      .filter(
        (item) => item.target?.kind === kind && item.target.id === id && item.stage !== 'publicado',
      )
      .map((item) => this.clone(item))
  }

  async contentRoles(kind: ContentRoleTarget, id: string): Promise<ContentRolesView> {
    return (
      this.roles.find((entry) => entry.targetKind === kind && entry.targetId === id) ?? {
        targetKind: kind,
        targetId: id,
        roles: [],
      }
    )
  }

  async replaceContentRoles(input: ContentRolesView): Promise<ContentRolesView> {
    this.roles = this.roles.filter(
      (entry) => !(entry.targetKind === input.targetKind && entry.targetId === input.targetId),
    )
    this.roles.push(structuredClone(input))
    return structuredClone(input)
  }
}

/** Estado de publicação do conteúdo, escolhido pelo teste. */
export class FakeEditorialTargetStatus implements EditorialTargetStatus {
  live = new Set<string>()
  async isLive(kind: EditorialTargetKind, id: string) {
    return this.live.has(`${kind}:${id}`)
  }
}
