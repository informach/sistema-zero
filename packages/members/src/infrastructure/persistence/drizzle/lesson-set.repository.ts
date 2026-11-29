import type { LessonSection } from '@sistemazero/core/learning'
import type { LessonSetStatus } from '@sistemazero/core/lesson-sets'
import { and, asc, eq, inArray, ne, type SQL } from 'drizzle-orm'
import type {
  LessonSetCourseRecord,
  LessonSetOutlineLesson,
  LessonSetRecord,
} from '../../../domain/lesson-sets/lesson-set'
import type {
  LessonSetChanges,
  LessonSetRepository,
} from '../../../domain/ports/lesson-set-repository.port'
import type { Database } from './db'
import { courses, lessonSetItems, lessonSets, lessonStructures, lessons, modules } from './schema'

type LessonSetRow = typeof lessonSets.$inferSelect

const COURSE_FIELDS = {
  id: courses.id,
  title: courses.title,
  slug: courses.slug,
  status: courses.status,
  audience: courses.audience,
  learner: courses.learner,
  modality: courses.modality,
}

/**
 * Os conjuntos de aulas (lote 18) no Postgres: `lesson_sets` e `lesson_set_items` (migration
 * `0180_lesson_sets`), e as leituras do conteúdo que a vista pede (curso, aulas do curso com o
 * módulo, estrutura publicada). Nenhuma escrita fora das duas tabelas novas.
 */
export class DrizzleLessonSetRepository implements LessonSetRepository {
  constructor(private readonly db: Database) {}

  async list(filter: { courseId?: string; status?: LessonSetStatus }): Promise<LessonSetRecord[]> {
    const conditions: SQL[] = []
    if (filter.courseId) conditions.push(eq(lessonSets.courseId, filter.courseId))
    if (filter.status) conditions.push(eq(lessonSets.status, filter.status))
    const rows = await this.db
      .select()
      .from(lessonSets)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(asc(lessonSets.createdAt), asc(lessonSets.id))
    return this.withItems(rows)
  }

  async find(id: string): Promise<LessonSetRecord | null> {
    const rows = await this.db.select().from(lessonSets).where(eq(lessonSets.id, id))
    const [set] = await this.withItems(rows)
    return set ?? null
  }

  async insert(set: LessonSetRecord): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.insert(lessonSets).values({
        id: set.id,
        courseId: set.courseId,
        title: set.title,
        description: set.description,
        meetings: set.meetings,
        status: set.status,
        createdBy: set.createdBy,
        updatedBy: set.updatedBy,
        createdAt: set.createdAt,
        updatedAt: set.updatedAt,
      })
      if (set.lessonIds.length)
        await tx.insert(lessonSetItems).values(
          set.lessonIds.map((lessonId, index) => ({
            setId: set.id,
            lessonId,
            position: index + 1,
          })),
        )
    })
  }

  async update(id: string, changes: LessonSetChanges): Promise<LessonSetRecord | null> {
    const updated = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(lessonSets)
        .set({
          ...(changes.title !== undefined ? { title: changes.title } : {}),
          ...(changes.description !== undefined ? { description: changes.description } : {}),
          ...(changes.meetings !== undefined ? { meetings: changes.meetings } : {}),
          ...(changes.status !== undefined ? { status: changes.status } : {}),
          updatedBy: changes.updatedBy,
          updatedAt: changes.updatedAt,
        })
        .where(eq(lessonSets.id, id))
        .returning({ id: lessonSets.id })
      if (!row) return false
      if (changes.lessonIds) {
        // Troca a lista inteira: a posição é única por conjunto, então apaga antes de inserir.
        await tx.delete(lessonSetItems).where(eq(lessonSetItems.setId, id))
        if (changes.lessonIds.length)
          await tx.insert(lessonSetItems).values(
            changes.lessonIds.map((lessonId, index) => ({
              setId: id,
              lessonId,
              position: index + 1,
            })),
          )
      }
      return true
    })
    return updated ? this.find(id) : null
  }

  async deleteDraft(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(lessonSets)
      .where(and(eq(lessonSets.id, id), eq(lessonSets.status, 'rascunho')))
      .returning({ id: lessonSets.id })
    return deleted.length > 0
  }

  async coursesByIds(ids: readonly string[]): Promise<LessonSetCourseRecord[]> {
    if (!ids.length) return []
    return this.db
      .select(COURSE_FIELDS)
      .from(courses)
      .where(inArray(courses.id, [...ids]))
  }

  async eligibleCourses(): Promise<LessonSetCourseRecord[]> {
    return this.db
      .select(COURSE_FIELDS)
      .from(courses)
      .where(
        and(
          eq(courses.audience, 'kids'),
          eq(courses.learner, 'child'),
          eq(courses.modality, 'recorded'),
          ne(courses.status, 'archived'),
        ),
      )
  }

  async outline(courseIds: readonly string[]): Promise<LessonSetOutlineLesson[]> {
    if (!courseIds.length) return []
    const rows = await this.db
      .select({
        id: lessons.id,
        courseId: lessons.courseId,
        title: lessons.title,
        isPublished: lessons.isPublished,
        archivedAt: lessons.archivedAt,
        moduleArchivedAt: modules.archivedAt,
        moduleSortOrder: modules.sortOrder,
        sortOrder: lessons.sortOrder,
      })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(inArray(lessons.courseId, [...courseIds]))
    return rows.map((row) => ({
      id: row.id,
      courseId: row.courseId,
      title: row.title,
      isPublished: row.isPublished,
      archived: row.archivedAt !== null,
      moduleArchived: row.moduleArchivedAt !== null,
      moduleSortOrder: row.moduleSortOrder,
      sortOrder: row.sortOrder,
    }))
  }

  async sections(lessonIds: readonly string[]): Promise<Map<string, LessonSection[]>> {
    if (!lessonIds.length) return new Map()
    const rows = await this.db
      .select({ lessonId: lessonStructures.lessonId, sections: lessonStructures.sections })
      .from(lessonStructures)
      .where(inArray(lessonStructures.lessonId, [...lessonIds]))
    return new Map(rows.map((row) => [row.lessonId, row.sections]))
  }

  private async withItems(rows: readonly LessonSetRow[]): Promise<LessonSetRecord[]> {
    if (!rows.length) return []
    const items = await this.db
      .select({ setId: lessonSetItems.setId, lessonId: lessonSetItems.lessonId })
      .from(lessonSetItems)
      .where(
        inArray(
          lessonSetItems.setId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(asc(lessonSetItems.setId), asc(lessonSetItems.position))
    const bySet = new Map<string, string[]>()
    for (const item of items)
      bySet.set(item.setId, [...(bySet.get(item.setId) ?? []), item.lessonId])
    return rows.map((row) => ({
      id: row.id,
      courseId: row.courseId,
      title: row.title,
      description: row.description,
      meetings: row.meetings,
      status: row.status,
      lessonIds: bySet.get(row.id) ?? [],
      createdBy: row.createdBy,
      updatedBy: row.updatedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }))
  }
}
