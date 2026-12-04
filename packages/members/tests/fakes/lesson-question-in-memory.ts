import { randomUUID } from 'node:crypto'
import {
  type LessonQuestionDecision,
  type LessonQuestionGroupView,
  type LessonQuestionLesson,
  type LessonQuestionPageInput,
  type LessonQuestionView,
  lessonQuestionCursorFor,
  secondsWindow,
} from '@sistemazero/core/lesson-questions'
import type {
  LessonQuestionPerson,
  LessonQuestionRepository,
} from '../../src/domain/ports/lesson-question-repository.port'

interface FakeQuestion extends LessonQuestionView {
  lessonId: string
}

interface FakeGroup {
  id: string
  lessonId: string
  courseId: string
  subject: string
  messageIds: string[]
  decision: LessonQuestionDecision | null
  decidedBy: LessonQuestionPerson | null
  decidedAt: string | null
  editorialItemId: string | null
  version: number
  createdBy: LessonQuestionPerson
  createdAt: string
}

/** A triagem em memória: perguntas soltas por aula e grupos com as mesmas regras do banco. */
export class InMemoryLessonQuestionRepository implements LessonQuestionRepository {
  lessonList: Omit<LessonQuestionLesson, 'total' | 'open' | 'oldestOpenAt'>[] = []
  questionList: FakeQuestion[] = []
  groupList: FakeGroup[] = []

  private groupOf(messageId: string) {
    return this.groupList.find((group) => group.messageIds.includes(messageId))?.id ?? null
  }

  private counted(lesson: (typeof this.lessonList)[number]): LessonQuestionLesson {
    const mine = this.questionList.filter((q) => q.lessonId === lesson.lessonId)
    const open = mine.filter((q) => this.groupOf(q.messageId) === null)
    return {
      ...lesson,
      total: mine.length,
      open: open.length,
      oldestOpenAt: open.map((q) => q.createdAt).sort()[0] ?? null,
    }
  }

  async lessons(input: {
    since: Date
    audience: 'kids' | 'adult' | null
    courseIds?: readonly string[] | null
  }) {
    const courseIds = input.courseIds ?? null
    return this.lessonList
      .filter((lesson) => !input.audience || lesson.audience === input.audience)
      .filter((lesson) => courseIds === null || courseIds.includes(lesson.courseId))
      .map((lesson) => this.counted(lesson))
      .filter((lesson) => lesson.total > 0)
  }

  async lesson(lessonId: string) {
    const lesson = this.lessonList.find((candidate) => candidate.lessonId === lessonId)
    return lesson ? this.counted(lesson) : null
  }

  async questions(lessonId: string, _since: Date, page: LessonQuestionPageInput) {
    const compare = (
      left: ReturnType<typeof lessonQuestionCursorFor>,
      right: ReturnType<typeof lessonQuestionCursorFor>,
    ) =>
      (left.videoSecond ?? Infinity) - (right.videoSecond ?? Infinity) ||
      left.createdAt.localeCompare(right.createdAt) ||
      left.messageId.localeCompare(right.messageId)
    const rows = this.questionList
      .filter((q) => q.lessonId === lessonId)
      .map(({ lessonId: _lessonId, ...q }) => ({ ...q, groupId: this.groupOf(q.messageId) }))
      .sort((a, b) =>
        compare(lessonQuestionCursorFor(lessonId, a), lessonQuestionCursorFor(lessonId, b)),
      )
      .filter((q) => !page.after || compare(lessonQuestionCursorFor(lessonId, q), page.after) > 0)
    const items = rows.slice(0, page.limit),
      last = items.at(-1)
    return {
      items,
      nextCursor: rows.length > page.limit && last ? lessonQuestionCursorFor(lessonId, last) : null,
    }
  }

  private view(group: FakeGroup): LessonQuestionGroupView {
    const seconds = this.questionList
      .filter((q) => group.messageIds.includes(q.messageId))
      .map((q) => q.videoSecond)
    return {
      id: group.id,
      lessonId: group.lessonId,
      courseId: group.courseId,
      subject: group.subject,
      ...secondsWindow(seconds),
      questionCount: group.messageIds.length,
      decision: group.decision,
      decidedBy: group.decidedBy,
      decidedAt: group.decidedAt,
      editorialItemId: group.editorialItemId,
      publishedAt: null,
      weekly: [],
      version: group.version,
      createdBy: group.createdBy,
      createdAt: group.createdAt,
    }
  }

  async groups(lessonId: string) {
    return this.groupList.filter((g) => g.lessonId === lessonId).map((g) => this.view(g))
  }

  async group(id: string) {
    const group = this.groupList.find((candidate) => candidate.id === id)
    return group ? this.view(group) : null
  }

  private eligible(lessonId: string, ids: readonly string[], groupId: string | null) {
    return ids.every((id) => {
      const question = this.questionList.find((q) => q.messageId === id)
      const owner = this.groupOf(id)
      return question?.lessonId === lessonId && (owner === null || owner === groupId)
    })
  }

  async createGroup(
    input: { lessonId: string; courseId: string; subject: string; messageIds: readonly string[] },
    by: LessonQuestionPerson,
    now: Date,
  ) {
    if (!this.eligible(input.lessonId, input.messageIds, null)) return null
    const id = randomUUID()
    this.groupList.push({
      id,
      lessonId: input.lessonId,
      courseId: input.courseId,
      subject: input.subject,
      messageIds: [...input.messageIds],
      decision: null,
      decidedBy: null,
      decidedAt: null,
      editorialItemId: null,
      version: 1,
      createdBy: by,
      createdAt: now.toISOString(),
    })
    return id
  }

  async updateGroup(
    id: string,
    patch: {
      version: number
      subject?: string
      addMessageIds?: readonly string[]
      removeMessageIds?: readonly string[]
    },
  ) {
    const group = this.groupList.find((candidate) => candidate.id === id)
    if (!group || group.version !== patch.version) return 'conflict' as const
    if (group.decision) return 'decided' as const
    if (patch.addMessageIds && !this.eligible(group.lessonId, patch.addMessageIds, id))
      return 'conflict' as const
    const next = [
      ...new Set([
        ...group.messageIds.filter((m) => !patch.removeMessageIds?.includes(m)),
        ...(patch.addMessageIds ?? []),
      ]),
    ]
    if (next.length === 0) return 'empty' as const
    group.messageIds = next
    if (patch.subject) group.subject = patch.subject
    group.version += 1
    return 'ok' as const
  }

  async decide(
    id: string,
    version: number,
    decision: LessonQuestionDecision,
    by: LessonQuestionPerson,
    now: Date,
  ) {
    const group = this.groupList.find((candidate) => candidate.id === id)
    if (!group || group.version !== version || group.decision) return false
    group.decision = decision
    group.decidedBy = by
    group.decidedAt = now.toISOString()
    group.version += 1
    return true
  }

  async linkItem(id: string, editorialItemId: string) {
    const group = this.groupList.find((candidate) => candidate.id === id)
    if (!group || (group.editorialItemId && group.editorialItemId !== editorialItemId)) return false
    group.editorialItemId = editorialItemId
    group.version += 1
    return true
  }
}
