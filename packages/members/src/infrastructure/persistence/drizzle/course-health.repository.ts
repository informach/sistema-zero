import {
  COURSE_HEALTH_QUESTION_DAYS,
  COURSE_HEALTH_RETURN_DAYS,
  type CourseHealthView,
  healthCount,
  healthRate,
} from '@sistemazero/core/course-health'
import { and, asc, countDistinct, eq, gte, inArray, isNull, min, sql } from 'drizzle-orm'
import type {
  CourseHealthReader,
  MaterialDownloadLog,
} from '../../../domain/ports/course-health.port'
import type { Database } from './db'
import {
  learningConversations as conversations,
  courses,
  lessonBlocks,
  lessonCompletions,
  lessonMaterialDownloads,
  lessonProgress,
  lessons,
  learningConversationMessages as messages,
  modules,
} from './schema'

const DAY = 86_400_000

/**
 * As leituras da Saúde do curso. Começar = ter aberto (posição guardada) ou concluído uma aula.
 * A "volta depois de 30 dias" compara a primeira conclusão com a última atividade de cada pessoa
 * no curso (quem nunca concluiu uma aula fica fora da base).
 */
export class DrizzleCourseHealthRepository implements CourseHealthReader, MaterialDownloadLog {
  constructor(private readonly db: Database) {}

  async record(input: {
    lessonId: string
    courseId: string
    attachmentId: string
    userId: string
    at: Date
  }): Promise<void> {
    await this.db
      .insert(lessonMaterialDownloads)
      .values({
        lessonId: input.lessonId,
        courseId: input.courseId,
        attachmentId: input.attachmentId,
        userId: input.userId,
        firstAt: input.at,
        lastAt: input.at,
      })
      .onConflictDoUpdate({
        target: [
          lessonMaterialDownloads.lessonId,
          lessonMaterialDownloads.attachmentId,
          lessonMaterialDownloads.userId,
        ],
        set: {
          lastAt: input.at,
          downloads: sql`${lessonMaterialDownloads.downloads} + 1`,
        },
      })
  }

  async read(courseId: string, now: Date): Promise<CourseHealthView | null> {
    const [course] = await this.db
      .select({ id: courses.id, title: courses.title })
      .from(courses)
      .where(eq(courses.id, courseId))
    if (!course) return null
    const lessonRows = await this.db
      .select({ lessonId: lessons.id, title: lessons.title, moduleTitle: modules.title })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(and(eq(lessons.courseId, courseId), eq(lessons.isPublished, true)))
      .orderBy(asc(modules.sortOrder), asc(lessons.sortOrder))
    const ids = lessonRows.map((row) => row.lessonId)
    const since = new Date(now.getTime() - COURSE_HEALTH_QUESTION_DAYS * DAY)
    const returnCut = new Date(now.getTime() - COURSE_HEALTH_RETURN_DAYS * DAY)

    const [reachedRows, completedRows, people, finishers, questionRows, minuteRows] =
      await Promise.all([
        this.db.execute<{ lessonId: string; people: number }>(sql`
          select lesson_id as "lessonId", count(distinct user_id)::int as people from (
            select user_id, lesson_id from ${lessonProgress} where course_id = ${courseId}
            union
            select user_id, lesson_id from ${lessonCompletions} where course_id = ${courseId}
          ) as reached group by lesson_id`),
        this.db
          .select({
            lessonId: lessonCompletions.lessonId,
            people: countDistinct(lessonCompletions.userId),
          })
          .from(lessonCompletions)
          .where(eq(lessonCompletions.courseId, courseId))
          .groupBy(lessonCompletions.lessonId),
        // A volta conta a partir da PRIMEIRA conclusão (que nunca é sobrescrita; a posição de cada
        // aula guarda só a última abertura). Quem nunca concluiu uma aula fica fora da base.
        this.db.execute<{ starters: number; eligible: number; returned: number }>(sql`
          select count(*)::int as starters,
            count(*) filter (where first_done <= ${returnCut.toISOString()}::timestamptz)::int as eligible,
            count(*) filter (
              where first_done <= ${returnCut.toISOString()}::timestamptz
                and last_at >= first_done + interval '${sql.raw(String(COURSE_HEALTH_RETURN_DAYS))} days'
            )::int as returned
          from (
            select user_id, min(at) filter (where done) as first_done, max(at) as last_at from (
              select user_id, updated_at as at, false as done
                from ${lessonProgress} where course_id = ${courseId}
              union all
              select user_id, completed_at as at, true as done
                from ${lessonCompletions} where course_id = ${courseId}
            ) as activity group by user_id
          ) as people`),
        ids.length === 0
          ? Promise.resolve([{ finishers: 0 }])
          : this.db.execute<{ finishers: number }>(sql`
          select count(*)::int as finishers from (
            select c.user_id from ${lessonCompletions} c
            join ${lessons} l on l.id = c.lesson_id and l.is_published
            where c.course_id = ${courseId}
            group by c.user_id
            having count(distinct c.lesson_id) >= ${ids.length}
          ) as done`),
        this.db.execute<{ lessonId: string; questions: number }>(sql`
          select c.lesson_id as "lessonId", count(*)::int as questions
          from ${messages} m join ${conversations} c on c.id = m.conversation_id
          where c.course_id = ${courseId} and c.context_type = 'lesson_section'
            and c.last_message_at >= ${since.toISOString()}::timestamptz
            and m.author_role = 'student' and m.help_context is not null
            and m.created_at >= ${since.toISOString()}::timestamptz
          group by c.lesson_id`),
        this.db.execute<{ lessonId: string; minute: number; questions: number }>(sql`
          select c.lesson_id as "lessonId", (m.video_second / 60)::int as minute,
            count(*)::int as questions
          from ${messages} m join ${conversations} c on c.id = m.conversation_id
          where c.course_id = ${courseId} and c.context_type = 'lesson_section'
            and c.last_message_at >= ${since.toISOString()}::timestamptz
            and m.author_role = 'student' and m.help_context is not null
            and m.video_second is not null
            and m.created_at >= ${since.toISOString()}::timestamptz
          group by c.lesson_id, 2`),
      ])
    // A contagem de downloads começou com a Saúde do curso: o material compara com as conclusões
    // do MESMO período, nunca com todas as conclusões de antes.
    const [countingStart] = await this.db
      .select({ at: min(lessonMaterialDownloads.firstAt) })
      .from(lessonMaterialDownloads)
      .where(eq(lessonMaterialDownloads.courseId, courseId))
    const downloadsSince = countingStart?.at ? new Date(countingStart.at) : null
    const [materials, downloads, completedSince] = await Promise.all([
      ids.length === 0
        ? Promise.resolve([] as { lessonId: string }[])
        : this.db
            .selectDistinct({ lessonId: lessonBlocks.lessonId })
            .from(lessonBlocks)
            .where(
              and(
                inArray(lessonBlocks.lessonId, ids),
                eq(lessonBlocks.kind, 'materials'),
                // Bloco apagado fica arquivado: a aula deixa de ter material.
                isNull(lessonBlocks.archivedAt),
              ),
            ),
      this.db
        .select({
          lessonId: lessonMaterialDownloads.lessonId,
          people: countDistinct(lessonMaterialDownloads.userId),
        })
        .from(lessonMaterialDownloads)
        .where(eq(lessonMaterialDownloads.courseId, courseId))
        .groupBy(lessonMaterialDownloads.lessonId),
      downloadsSince
        ? this.db
            .select({
              lessonId: lessonCompletions.lessonId,
              people: countDistinct(lessonCompletions.userId),
            })
            .from(lessonCompletions)
            .where(
              and(
                eq(lessonCompletions.courseId, courseId),
                gte(lessonCompletions.completedAt, downloadsSince),
              ),
            )
            .groupBy(lessonCompletions.lessonId)
        : Promise.resolve([] as { lessonId: string; people: number }[]),
    ])

    const totals = [...people][0]
    const starters = healthCount(Number(totals?.starters ?? 0))
    const eligible = healthCount(Number(totals?.eligible ?? 0))
    const returned = healthCount(Number(totals?.returned ?? 0))
    const reached = new Map(
      [...reachedRows].map((row) => [String(row.lessonId), Number(row.people)]),
    )
    const completed = new Map(completedRows.map((row) => [row.lessonId, Number(row.people)]))
    const questions = new Map(
      [...questionRows].map((row) => [String(row.lessonId), Number(row.questions)]),
    )
    const busiest = new Map<string, { minute: number; questions: number }>()
    for (const row of minuteRows) {
      const key = String(row.lessonId)
      const current = busiest.get(key)
      const value = { minute: Number(row.minute), questions: Number(row.questions) }
      if (
        !current ||
        value.questions > current.questions ||
        (value.questions === current.questions && value.minute < current.minute)
      )
        busiest.set(key, value)
    }
    const withMaterials = new Set(materials.map((row) => row.lessonId))
    const downloaded = new Map(downloads.map((row) => [row.lessonId, Number(row.people)]))
    const doneSince = new Map(completedSince.map((row) => [row.lessonId, Number(row.people)]))

    return {
      courseId: course.id,
      title: course.title,
      starters,
      finishers: healthCount(Number([...finishers][0]?.finishers ?? 0)),
      eligibleForReturn: eligible,
      returned,
      returnRate: healthRate(returned, eligible),
      downloadsSince: downloadsSince?.toISOString() ?? null,
      lessons: lessonRows.map((lesson) => {
        const done = healthCount(completed.get(lesson.lessonId) ?? 0)
        return {
          lessonId: lesson.lessonId,
          title: lesson.title,
          moduleTitle: lesson.moduleTitle,
          reached: healthCount(reached.get(lesson.lessonId) ?? 0),
          completed: done,
          completedRate: healthRate(done, starters),
          questions: questions.get(lesson.lessonId) ?? 0,
          busiestMinute: busiest.get(lesson.lessonId) ?? null,
          hasMaterials: withMaterials.has(lesson.lessonId),
          downloaded: withMaterials.has(lesson.lessonId)
            ? healthCount(downloaded.get(lesson.lessonId) ?? 0)
            : null,
          completedSinceDownloads: withMaterials.has(lesson.lessonId)
            ? healthCount(doneSince.get(lesson.lessonId) ?? 0)
            : null,
        }
      }),
    }
  }
}
