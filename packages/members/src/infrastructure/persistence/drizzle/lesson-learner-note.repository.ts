import { randomUUID } from 'node:crypto'
import { and, desc, eq, inArray } from 'drizzle-orm'
import type {
  LessonLearnerNoteRepository,
  RecentLessonLearnerNote,
  StoredLessonLearnerNote,
} from '../../../domain/ports/lesson-learner-note-repository.port'
import type { Database } from './db'
import { courses, lessonLearnerNotes, lessonStructures, lessons } from './schema'

const columns = {
  kind: lessonLearnerNotes.kind,
  sectionId: lessonLearnerNotes.sectionId,
  text: lessonLearnerNotes.text,
  spoken: lessonLearnerNotes.spoken,
  updatedAt: lessonLearnerNotes.updatedAt,
}

/** O que a criança conta na aula, na conta (`lesson_learner_notes`, members 0320). */
export class DrizzleLessonLearnerNoteRepository implements LessonLearnerNoteRepository {
  constructor(
    private readonly db: Database,
    private readonly id: () => string = randomUUID,
  ) {}

  async listForLesson(profileId: string, lessonId: string): Promise<StoredLessonLearnerNote[]> {
    return this.db
      .select(columns)
      .from(lessonLearnerNotes)
      .where(
        and(eq(lessonLearnerNotes.profileId, profileId), eq(lessonLearnerNotes.lessonId, lessonId)),
      )
      .orderBy(desc(lessonLearnerNotes.updatedAt), lessonLearnerNotes.id)
  }

  /**
   * Um registro por perfil, aula, parte e tipo: a chave única é `nulls not distinct`, então a
   * reflexão e o "aprendi" (sem parte) também caem no `on conflict` e trocam o texto.
   */
  async upsert(input: Parameters<LessonLearnerNoteRepository['upsert']>[0]) {
    const [row] = await this.db
      .insert(lessonLearnerNotes)
      .values({
        id: this.id(),
        profileId: input.profileId,
        lessonId: input.lessonId,
        sectionId: input.sectionId,
        kind: input.kind,
        text: input.text,
        spoken: input.spoken,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .onConflictDoUpdate({
        target: [
          lessonLearnerNotes.profileId,
          lessonLearnerNotes.lessonId,
          lessonLearnerNotes.sectionId,
          lessonLearnerNotes.kind,
        ],
        set: { text: input.text, spoken: input.spoken, updatedAt: input.now },
      })
      .returning(columns)
    if (!row) throw new Error('O registro da aula não foi gravado.')
    return row
  }

  async recentForProfile(profileId: string, limit: number): Promise<RecentLessonLearnerNote[]> {
    const rows = await this.db
      .select({
        ...columns,
        lessonId: lessonLearnerNotes.lessonId,
        lessonTitle: lessons.title,
        courseTitle: courses.title,
      })
      .from(lessonLearnerNotes)
      .innerJoin(lessons, eq(lessons.id, lessonLearnerNotes.lessonId))
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(eq(lessonLearnerNotes.profileId, profileId))
      .orderBy(desc(lessonLearnerNotes.updatedAt), lessonLearnerNotes.id)
      .limit(limit)
    const lessonIds = [...new Set(rows.filter((row) => row.sectionId).map((row) => row.lessonId))]
    const structures = lessonIds.length
      ? await this.db
          .select({ lessonId: lessonStructures.lessonId, sections: lessonStructures.sections })
          .from(lessonStructures)
          .where(inArray(lessonStructures.lessonId, lessonIds))
      : []
    const titles = new Map(
      structures.flatMap((structure) =>
        structure.sections.map(
          (section) => [`${structure.lessonId}:${section.id}`, section.title] as const,
        ),
      ),
    )
    return rows.map((row) => ({
      ...row,
      sectionTitle: row.sectionId
        ? titles.get(`${row.lessonId}:${row.sectionId}`)?.trim() || null
        : null,
    }))
  }
}
