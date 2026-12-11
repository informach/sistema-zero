import type { LessonLearnerDrawingKind } from '@sistemazero/core/learning/lesson-learner-notes'
import type {
  LessonLearnerDrawingRepository,
  LessonLearnerNoteRepository,
  RecentLessonLearnerDrawing,
  RecentLessonLearnerNote,
  StoredLessonLearnerDrawing,
  StoredLessonLearnerNote,
} from '../../src/domain/ports/lesson-learner-note-repository.port'

export interface InMemoryLessonLearnerNoteRow extends StoredLessonLearnerNote {
  profileId: string
  lessonId: string
  createdAt: Date
}

/**
 * Espelho em memória de `lesson_learner_notes`: a chave única (perfil, aula, parte, tipo) com a
 * parte nula igual a outra nula, como o `nulls not distinct` do SQL; ordem `updated_at desc`.
 */
export class InMemoryLessonLearnerNoteRepository implements LessonLearnerNoteRepository {
  readonly rows: InMemoryLessonLearnerNoteRow[] = []
  constructor(
    private readonly titles: (
      lessonId: string,
      sectionId: string | null,
    ) => { lessonTitle: string; courseTitle: string; sectionTitle: string | null } | null = () =>
      null,
  ) {}

  async listForLesson(profileId: string, lessonId: string) {
    return this.sorted()
      .filter((row) => row.profileId === profileId && row.lessonId === lessonId)
      .map(stored)
  }

  async upsert(input: Parameters<LessonLearnerNoteRepository['upsert']>[0]) {
    const found = this.rows.find(
      (row) =>
        row.profileId === input.profileId &&
        row.lessonId === input.lessonId &&
        row.sectionId === input.sectionId &&
        row.kind === input.kind,
    )
    if (found) {
      found.text = input.text
      found.spoken = input.spoken
      found.updatedAt = input.now
      return stored(found)
    }
    const row: InMemoryLessonLearnerNoteRow = {
      profileId: input.profileId,
      lessonId: input.lessonId,
      sectionId: input.sectionId,
      kind: input.kind,
      text: input.text,
      spoken: input.spoken,
      createdAt: input.now,
      updatedAt: input.now,
    }
    this.rows.push(row)
    return stored(row)
  }

  async recentForProfile(profileId: string, limit: number): Promise<RecentLessonLearnerNote[]> {
    return this.sorted()
      .filter((row) => row.profileId === profileId)
      .flatMap((row) => {
        const title = this.titles(row.lessonId, row.sectionId)
        return title ? [{ ...stored(row), lessonId: row.lessonId, ...title }] : []
      })
      .slice(0, limit)
  }

  private sorted() {
    return [...this.rows].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
  }
}

function stored(row: InMemoryLessonLearnerNoteRow): StoredLessonLearnerNote {
  return {
    kind: row.kind,
    sectionId: row.sectionId,
    text: row.text,
    spoken: row.spoken,
    updatedAt: row.updatedAt,
  }
}

export interface InMemoryLessonLearnerDrawingRow extends StoredLessonLearnerDrawing {
  profileId: string
  lessonId: string
}

/** Espelho em memória de `lesson_learner_drawings`: um por perfil, aula e tipo. */
export class InMemoryLessonLearnerDrawingRepository implements LessonLearnerDrawingRepository {
  readonly rows: InMemoryLessonLearnerDrawingRow[] = []
  constructor(
    private readonly titles: (
      lessonId: string,
    ) => { lessonTitle: string; courseTitle: string } | null = () => null,
  ) {}

  async findForLesson(profileId: string, lessonId: string, kind: LessonLearnerDrawingKind) {
    const row = this.rows.find(
      (item) => item.profileId === profileId && item.lessonId === lessonId && item.kind === kind,
    )
    return row ? storedDrawing(row) : null
  }

  async upsert(input: Parameters<LessonLearnerDrawingRepository['upsert']>[0]) {
    const found = this.rows.find(
      (row) =>
        row.profileId === input.profileId &&
        row.lessonId === input.lessonId &&
        row.kind === input.kind,
    )
    const replacedKey = found && found.objectKey !== input.objectKey ? found.objectKey : null
    const row: InMemoryLessonLearnerDrawingRow = {
      profileId: input.profileId,
      lessonId: input.lessonId,
      kind: input.kind,
      objectKey: input.objectKey,
      width: input.width,
      height: input.height,
      bytes: input.bytes,
      updatedAt: input.now,
    }
    if (found) Object.assign(found, row)
    else this.rows.push(row)
    return { drawing: storedDrawing(row), replacedKey }
  }

  async recentForProfile(profileId: string, limit: number): Promise<RecentLessonLearnerDrawing[]> {
    return [...this.rows]
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .filter((row) => row.profileId === profileId)
      .flatMap((row) => {
        const title = this.titles(row.lessonId)
        return title ? [{ ...storedDrawing(row), lessonId: row.lessonId, ...title }] : []
      })
      .slice(0, limit)
  }
}

function storedDrawing(row: InMemoryLessonLearnerDrawingRow): StoredLessonLearnerDrawing {
  return {
    kind: row.kind,
    objectKey: row.objectKey,
    width: row.width,
    height: row.height,
    bytes: row.bytes,
    updatedAt: row.updatedAt,
  }
}
