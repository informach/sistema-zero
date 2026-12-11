import type {
  LessonLearnerNoteRepository,
  RecentLessonLearnerNote,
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
