import { randomUUID } from 'node:crypto'
import type { LessonLearnerDrawingKind } from '@sistemazero/core/learning/lesson-learner-notes'
import { and, desc, eq } from 'drizzle-orm'
import type {
  LessonLearnerDrawingRepository,
  RecentLessonLearnerDrawing,
  StoredLessonLearnerDrawing,
} from '../../../domain/ports/lesson-learner-note-repository.port'
import type { Database } from './db'
import { courses, lessonLearnerDrawings, lessons } from './schema'

const columns = {
  kind: lessonLearnerDrawings.kind,
  objectKey: lessonLearnerDrawings.objectKey,
  width: lessonLearnerDrawings.width,
  height: lessonLearnerDrawings.height,
  bytes: lessonLearnerDrawings.bytes,
  updatedAt: lessonLearnerDrawings.updatedAt,
}

const ofLesson = (profileId: string, lessonId: string, kind: LessonLearnerDrawingKind) =>
  and(
    eq(lessonLearnerDrawings.profileId, profileId),
    eq(lessonLearnerDrawings.lessonId, lessonId),
    eq(lessonLearnerDrawings.kind, kind),
  )

/** O desenho da criança como resposta na aula (`lesson_learner_drawings`, 11/12/2026). */
export class DrizzleLessonLearnerDrawingRepository implements LessonLearnerDrawingRepository {
  constructor(
    private readonly db: Database,
    private readonly id: () => string = randomUUID,
  ) {}

  async findForLesson(
    profileId: string,
    lessonId: string,
    kind: LessonLearnerDrawingKind,
  ): Promise<StoredLessonLearnerDrawing | null> {
    const [row] = await this.db
      .select(columns)
      .from(lessonLearnerDrawings)
      .where(ofLesson(profileId, lessonId, kind))
      .limit(1)
    return row ?? null
  }

  /**
   * Troca o desenho e devolve a chave do anterior. A linha anterior é lida com `for update` na
   * mesma transação: duas gravações seguidas da mesma criança devolvem, cada uma, o arquivo que
   * ela tirou do lugar. (Duas PRIMEIRAS gravações simultâneas não têm linha para travar: a segunda
   * troca a primeira e o arquivo dela fica na pasta do perfil, que a exclusão varre.)
   */
  async upsert(input: Parameters<LessonLearnerDrawingRepository['upsert']>[0]) {
    return this.db.transaction(async (tx) => {
      const [before] = await tx
        .select({ objectKey: lessonLearnerDrawings.objectKey })
        .from(lessonLearnerDrawings)
        .where(ofLesson(input.profileId, input.lessonId, input.kind))
        .for('update')
      const [row] = await tx
        .insert(lessonLearnerDrawings)
        .values({
          id: this.id(),
          profileId: input.profileId,
          lessonId: input.lessonId,
          kind: input.kind,
          objectKey: input.objectKey,
          width: input.width,
          height: input.height,
          bytes: input.bytes,
          createdAt: input.now,
          updatedAt: input.now,
        })
        .onConflictDoUpdate({
          target: [
            lessonLearnerDrawings.profileId,
            lessonLearnerDrawings.lessonId,
            lessonLearnerDrawings.kind,
          ],
          set: {
            objectKey: input.objectKey,
            width: input.width,
            height: input.height,
            bytes: input.bytes,
            updatedAt: input.now,
          },
        })
        .returning(columns)
      if (!row) throw new Error('O desenho da aula não foi gravado.')
      const replacedKey = before && before.objectKey !== input.objectKey ? before.objectKey : null
      return { drawing: row, replacedKey }
    })
  }

  async recentForProfile(profileId: string, limit: number): Promise<RecentLessonLearnerDrawing[]> {
    return this.db
      .select({
        ...columns,
        lessonId: lessonLearnerDrawings.lessonId,
        lessonTitle: lessons.title,
        courseTitle: courses.title,
      })
      .from(lessonLearnerDrawings)
      .innerJoin(lessons, eq(lessons.id, lessonLearnerDrawings.lessonId))
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(eq(lessonLearnerDrawings.profileId, profileId))
      .orderBy(desc(lessonLearnerDrawings.updatedAt), lessonLearnerDrawings.id)
      .limit(limit)
  }
}
