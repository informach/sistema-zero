import { randomUUID } from 'node:crypto'
import type {
  LessonCurriculumRef,
  LessonCurriculumRefView,
} from '@sistemazero/core/learning/curriculum-refs'
import { asc, eq, inArray } from 'drizzle-orm'
import type { LessonCurriculumRefsRepository } from '../../../domain/ports/lesson-curriculum-refs.port'
import type { Database } from './db'
import { lessonCurriculumRefs, lessons } from './schema'

/**
 * E6: as referências da BNCC de cada aula. Gravar troca a lista inteira numa transação, com a aula
 * travada (`FOR UPDATE`): duas gravações ao mesmo tempo não misturam as listas. A data de criação
 * de um código que continua na aula é mantida.
 */
export class DrizzleLessonCurriculumRefsRepository implements LessonCurriculumRefsRepository {
  constructor(
    private readonly db: Database,
    private readonly id: () => string = randomUUID,
  ) {}

  async list(lessonId: string): Promise<LessonCurriculumRefView[] | null> {
    const [lesson] = await this.db
      .select({ id: lessons.id })
      .from(lessons)
      .where(eq(lessons.id, lessonId))
      .limit(1)
    if (!lesson) return null
    const rows = await this.db
      .select({
        code: lessonCurriculumRefs.code,
        text: lessonCurriculumRefs.text,
        position: lessonCurriculumRefs.position,
      })
      .from(lessonCurriculumRefs)
      .where(eq(lessonCurriculumRefs.lessonId, lessonId))
      .orderBy(asc(lessonCurriculumRefs.position))
    return rows
  }

  async listMany(lessonIds: readonly string[]): Promise<Map<string, LessonCurriculumRefView[]>> {
    const out = new Map<string, LessonCurriculumRefView[]>()
    if (!lessonIds.length) return out
    const rows = await this.db
      .select({
        lessonId: lessonCurriculumRefs.lessonId,
        code: lessonCurriculumRefs.code,
        text: lessonCurriculumRefs.text,
        position: lessonCurriculumRefs.position,
      })
      .from(lessonCurriculumRefs)
      .where(inArray(lessonCurriculumRefs.lessonId, [...lessonIds]))
      .orderBy(asc(lessonCurriculumRefs.lessonId), asc(lessonCurriculumRefs.position))
    for (const { lessonId, ...ref } of rows) {
      const list = out.get(lessonId) ?? []
      list.push(ref)
      out.set(lessonId, list)
    }
    return out
  }

  async replace(
    lessonId: string,
    refs: readonly LessonCurriculumRef[],
    updatedBy: string,
    now: Date,
  ): Promise<LessonCurriculumRefView[] | null> {
    return this.db.transaction(async (tx) => {
      const [lesson] = await tx
        .select({ id: lessons.id })
        .from(lessons)
        .where(eq(lessons.id, lessonId))
        .for('update')
      if (!lesson) return null
      const before = await tx
        .select({ code: lessonCurriculumRefs.code, createdAt: lessonCurriculumRefs.createdAt })
        .from(lessonCurriculumRefs)
        .where(eq(lessonCurriculumRefs.lessonId, lessonId))
      const createdAt = new Map(before.map((row) => [row.code, row.createdAt]))
      await tx.delete(lessonCurriculumRefs).where(eq(lessonCurriculumRefs.lessonId, lessonId))
      if (refs.length)
        await tx.insert(lessonCurriculumRefs).values(
          refs.map((ref, position) => ({
            id: this.id(),
            lessonId,
            code: ref.code,
            text: ref.text,
            position,
            updatedBy,
            createdAt: createdAt.get(ref.code) ?? now,
            updatedAt: now,
          })),
        )
      return refs.map((ref, position) => ({ code: ref.code, text: ref.text, position }))
    })
  }
}
