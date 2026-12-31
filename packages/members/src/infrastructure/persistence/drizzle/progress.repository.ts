import { and, count, desc, eq, inArray, isNull, max } from 'drizzle-orm'
import type { LessonFactKind } from '../../../domain/learning/legacy-lesson-fact-kind'
import type {
  ProgressRepository,
  RecentLessonActivity,
} from '../../../domain/ports/progress-repository.port'
import type { Database } from './db'
import { recordLessonCompletion } from './lesson-state-store'
import { publishedLessonPredicate } from './published-lesson-predicate'
import { courses, lessonCompletions, lessons, modules } from './schema'

export class DrizzleProgressRepository implements ProgressRepository {
  constructor(private readonly db: Database) {}

  async markComplete(
    userId: string,
    lessonId: string,
    courseId: string,
    now: Date,
    subjectKind: LessonFactKind,
  ): Promise<boolean> {
    return this.db.transaction((tx) =>
      recordLessonCompletion(tx, { userId, subjectKind }, lessonId, courseId, now),
    )
  }

  async countCompleted(userId: string, courseId: string): Promise<number> {
    const [row] = await this.db
      .select({ c: count() })
      .from(lessonCompletions)
      .innerJoin(lessons, eq(lessons.id, lessonCompletions.lessonId))
      .where(
        and(
          eq(lessonCompletions.userId, userId),
          eq(lessonCompletions.courseId, courseId),
          isNull(lessons.archivedAt),
        ),
      )
    return row?.c ?? 0
  }

  async countCompletedByCourseIds(
    userId: string,
    courseIds: string[],
  ): Promise<Map<string, number>> {
    if (courseIds.length === 0) return new Map()
    const rows = await this.db
      .select({ courseId: lessonCompletions.courseId, c: count() })
      .from(lessonCompletions)
      .innerJoin(lessons, eq(lessons.id, lessonCompletions.lessonId))
      .where(
        and(
          eq(lessonCompletions.userId, userId),
          inArray(lessonCompletions.courseId, courseIds),
          isNull(lessons.archivedAt),
        ),
      )
      .groupBy(lessonCompletions.courseId)
    return new Map(rows.map((r) => [r.courseId, r.c]))
  }

  async countCompletedByUsersAndCourseIds(
    userIds: string[],
    courseIds: string[],
  ): Promise<Map<string, Map<string, number>>> {
    if (userIds.length === 0 || courseIds.length === 0) return new Map()
    const rows = await this.db
      .select({
        userId: lessonCompletions.userId,
        courseId: lessonCompletions.courseId,
        c: count(),
      })
      .from(lessonCompletions)
      .innerJoin(lessons, eq(lessons.id, lessonCompletions.lessonId))
      .where(
        and(
          inArray(lessonCompletions.userId, userIds),
          inArray(lessonCompletions.courseId, courseIds),
          isNull(lessons.archivedAt),
        ),
      )
      .groupBy(lessonCompletions.userId, lessonCompletions.courseId)
    const out = new Map<string, Map<string, number>>()
    for (const row of rows) {
      const byCourse = out.get(row.userId) ?? new Map<string, number>()
      byCourse.set(row.courseId, row.c)
      out.set(row.userId, byCourse)
    }
    return out
  }

  async countCompletedPublished(userId: string, courseId: string): Promise<number> {
    // Join com `lessons` (FK mesmo schema): só conclusões de aulas AINDA
    // publicadas — o par correto do denominador `countPublishedLessons`.
    const [row] = await this.db
      .select({ c: count() })
      .from(lessonCompletions)
      .innerJoin(lessons, eq(lessonCompletions.lessonId, lessons.id))
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(
        and(
          eq(lessonCompletions.userId, userId),
          eq(lessonCompletions.courseId, courseId),
          publishedLessonPredicate(),
        ),
      )
    return row?.c ?? 0
  }

  async countCompletedPublishedByCourseIds(
    userId: string,
    courseIds: string[],
  ): Promise<Map<string, number>> {
    if (courseIds.length === 0) return new Map()
    const rows = await this.db
      .select({ courseId: lessonCompletions.courseId, c: count() })
      .from(lessonCompletions)
      .innerJoin(lessons, eq(lessonCompletions.lessonId, lessons.id))
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(
        and(
          eq(lessonCompletions.userId, userId),
          inArray(lessonCompletions.courseId, courseIds),
          publishedLessonPredicate(),
        ),
      )
      .groupBy(lessonCompletions.courseId)
    return new Map(rows.map((r) => [r.courseId, r.c]))
  }

  async listCompletedLessonIds(userId: string, courseId: string): Promise<string[]> {
    const rows = await this.db
      .select({ lessonId: lessonCompletions.lessonId })
      .from(lessonCompletions)
      .where(and(eq(lessonCompletions.userId, userId), eq(lessonCompletions.courseId, courseId)))
    return rows.map((r) => r.lessonId)
  }

  async listCompletedLessonIdsByCourseIds(
    userId: string,
    courseIds: string[],
  ): Promise<Map<string, string[]>> {
    if (courseIds.length === 0) return new Map()
    const rows = await this.db
      .select({ courseId: lessonCompletions.courseId, lessonId: lessonCompletions.lessonId })
      .from(lessonCompletions)
      .where(
        and(eq(lessonCompletions.userId, userId), inArray(lessonCompletions.courseId, courseIds)),
      )
    const out = new Map<string, string[]>()
    for (const r of rows) {
      const arr = out.get(r.courseId) ?? []
      arr.push(r.lessonId)
      out.set(r.courseId, arr)
    }
    return out
  }

  async lastCompletedAt(userId: string, courseId: string): Promise<Date | null> {
    const [row] = await this.db
      .select({ at: lessonCompletions.completedAt })
      .from(lessonCompletions)
      .where(and(eq(lessonCompletions.userId, userId), eq(lessonCompletions.courseId, courseId)))
      .orderBy(desc(lessonCompletions.completedAt))
      .limit(1)
    return row?.at ?? null
  }

  async lastCompletionByCourse(userId: string): Promise<Map<string, Date>> {
    const rows = await this.db
      .select({ courseId: lessonCompletions.courseId, at: max(lessonCompletions.completedAt) })
      .from(lessonCompletions)
      .where(eq(lessonCompletions.userId, userId))
      .groupBy(lessonCompletions.courseId)
    const out = new Map<string, Date>()
    for (const r of rows) {
      if (r.at) out.set(r.courseId, r.at)
    }
    return out
  }

  async lastCompletionByUsers(userIds: string[]): Promise<Map<string, Map<string, Date>>> {
    if (userIds.length === 0) return new Map()
    const rows = await this.db
      .select({
        userId: lessonCompletions.userId,
        courseId: lessonCompletions.courseId,
        at: max(lessonCompletions.completedAt),
      })
      .from(lessonCompletions)
      .where(inArray(lessonCompletions.userId, userIds))
      .groupBy(lessonCompletions.userId, lessonCompletions.courseId)
    const out = new Map<string, Map<string, Date>>()
    for (const row of rows) {
      if (!row.at) continue
      const byCourse = out.get(row.userId) ?? new Map<string, Date>()
      byCourse.set(row.courseId, row.at)
      out.set(row.userId, byCourse)
    }
    return out
  }

  async listRecentCompletions(userId: string, limit: number): Promise<RecentLessonActivity[]> {
    const rows = await this.db
      .select({
        lessonId: lessonCompletions.lessonId,
        lessonTitle: lessons.title,
        courseTitle: courses.title,
        at: lessonCompletions.completedAt,
      })
      .from(lessonCompletions)
      .leftJoin(lessons, eq(lessons.id, lessonCompletions.lessonId))
      .leftJoin(courses, eq(courses.id, lessonCompletions.courseId))
      .where(eq(lessonCompletions.userId, userId))
      .orderBy(desc(lessonCompletions.completedAt))
      .limit(limit)
    return rows.map((r) => ({
      lessonId: r.lessonId,
      lessonTitle: r.lessonTitle ?? null,
      courseTitle: r.courseTitle ?? null,
      at: r.at,
    }))
  }
}
