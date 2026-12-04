import {
  COURSE_HEALTH_QUESTION_DAYS,
  COURSE_HEALTH_RETURN_DAYS,
  type CourseHealthView,
  healthCount,
  healthRate,
  healthSubsetCount,
} from '@sistemazero/core/course-health'
import { playbackLessonStructure } from '@sistemazero/core/learning'
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { ConversationSourceUnavailableError } from '../../../domain/conversations/conversation-source-control'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { LessonFactKind } from '../../../domain/learning/legacy-lesson-fact-kind'
import { isRequiredMaterialItem } from '../../../domain/learning/required-material-item'
import type {
  CourseHealthReader,
  MaterialDownloadLog,
} from '../../../domain/ports/course-health.port'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { upsertLessonFact } from './lesson-fact-key-transition'
import { publishedLessonPredicate } from './published-lesson-predicate'
import {
  learningConversations as conversations,
  courses,
  learningLessonSubjects,
  lessonBlockProgress,
  lessonBlocks,
  lessonCompletions,
  lessonMaterialDownloads,
  lessonProgress,
  lessonStructures,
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
    subjectKind: LessonFactKind
    at: Date
  }): Promise<void> {
    await upsertLessonFact(this.db, (fact) =>
      fact
        .insert(lessonMaterialDownloads)
        .values({
          lessonId: input.lessonId,
          courseId: input.courseId,
          attachmentId: input.attachmentId,
          userId: input.userId,
          subjectKind: input.subjectKind,
          firstAt: input.at,
          lastAt: input.at,
        })
        .onConflictDoUpdate({
          target: [
            lessonMaterialDownloads.subjectKind,
            lessonMaterialDownloads.lessonId,
            lessonMaterialDownloads.attachmentId,
            lessonMaterialDownloads.userId,
          ],
          set: {
            lastAt: input.at,
            downloads: sql`${lessonMaterialDownloads.downloads} + 1`,
          },
        }),
    )
  }

  async read(courseId: string, now: Date): Promise<CourseHealthView | null> {
    return this.db.transaction(
      async (tx) => {
        let questionsState: 'available' | 'unavailable' = 'available'
        try {
          await assertCanonicalConversationSource(tx)
        } catch (error) {
          if (!(error instanceof ConversationSourceUnavailableError)) throw error
          questionsState = 'unavailable'
        }
        const [course] = await tx
          .select({ id: courses.id, title: courses.title })
          .from(courses)
          .where(eq(courses.id, courseId))
        if (!course) return null
        const lessonRows = await tx
          .select({ lessonId: lessons.id, title: lessons.title, moduleTitle: modules.title })
          .from(lessons)
          .innerJoin(modules, eq(modules.id, lessons.moduleId))
          .where(and(eq(lessons.courseId, courseId), publishedLessonPredicate()))
          .orderBy(asc(modules.sortOrder), asc(lessons.sortOrder), asc(lessons.id))
        const ids = lessonRows.map((row) => row.lessonId),
          onlyLessons = ids.length
            ? sql`in (${sql.join(
                ids.map((id) => sql`${id}::uuid`),
                sql`,`,
              )})`
            : sql`in (null::uuid)`
        const rawActivity = sql`
        select p.user_id,p.lesson_id,p.updated_at as at,false as done from ${lessonProgress} p
          where p.course_id=${courseId} and p.lesson_id ${onlyLessons}
        union all
        select c.user_id,c.lesson_id,c.completed_at as at,true as done from ${lessonCompletions} c
          where c.course_id=${courseId} and c.lesson_id ${onlyLessons}`
        const [unclassified] = await tx.execute<{ missing: boolean }>(sql`
        select exists(select 1 from (${rawActivity}) r left join ${learningLessonSubjects} b
          on b.subject_id=r.user_id and b.lesson_id=r.lesson_id where b.subject_id is null) as missing`)
        if (unclassified?.missing) throw new LearningSubjectClassificationRequiredError()
        const activity = sql`select r.*,b.subject_kind from (${rawActivity}) r join ${learningLessonSubjects} b
        on b.subject_id=r.user_id and b.lesson_id=r.lesson_id`
        const since = new Date(now.getTime() - COURSE_HEALTH_QUESTION_DAYS * DAY),
          returnCut = new Date(now.getTime() - COURSE_HEALTH_RETURN_DAYS * DAY)
        const [reachedRows, completedRows, people, finishers, questionRows, minuteRows] =
          await Promise.all([
            tx.execute<{ lessonId: string; people: number }>(
              sql`with activity as (${activity}) select lesson_id as "lessonId",count(distinct(subject_kind,user_id))::int as people from activity group by lesson_id`,
            ),
            tx.execute<{ lessonId: string; people: number }>(
              sql`with activity as (${activity}) select lesson_id as "lessonId",count(distinct(subject_kind,user_id))::int as people from activity where done group by lesson_id`,
            ),
            tx.execute<{
              starters: number
              eligible: number
              returned: number
            }>(sql`with activity as (${activity})
          select count(*)::int as starters,count(*) filter(where first_done<=${returnCut.toISOString()}::timestamptz)::int as eligible,
            count(*) filter(where first_done<=${returnCut.toISOString()}::timestamptz and last_at>=first_done+interval '${sql.raw(String(COURSE_HEALTH_RETURN_DAYS))} days')::int as returned
          from(select subject_kind,user_id,min(at) filter(where done) as first_done,max(at) as last_at from activity group by subject_kind,user_id) people`),
            tx.execute<{
              finishers: number
            }>(sql`with activity as (${activity}) select count(*)::int as finishers from(
          select subject_kind,user_id from activity where done group by subject_kind,user_id having count(distinct lesson_id)>=${ids.length} and ${ids.length}>0) done`),
            questionsState === 'available'
              ? tx.execute<{
                  lessonId: string
                  questions: number
                  people: number
                }>(sql`select c.lesson_id as "lessonId",count(*)::int as questions,count(distinct(c.subject_kind,c.subject_id))::int as people
          from ${messages} m join ${conversations} c on c.id=m.conversation_id where c.course_id=${courseId} and c.lesson_id ${onlyLessons}
          and c.context_type='lesson_section' and c.last_message_at>=${since.toISOString()}::timestamptz
          and m.author_role='student' and m.help_context is not null and m.created_at>=${since.toISOString()}::timestamptz group by c.lesson_id`)
              : Promise.resolve([]),
            questionsState === 'available'
              ? tx.execute<{
                  lessonId: string
                  minute: number
                  questions: number
                  people: number
                }>(sql`select c.lesson_id as "lessonId",(m.video_second/60)::int as minute,count(*)::int as questions,count(distinct(c.subject_kind,c.subject_id))::int as people
          from ${messages} m join ${conversations} c on c.id=m.conversation_id where c.course_id=${courseId} and c.lesson_id ${onlyLessons}
          and c.context_type='lesson_section' and c.last_message_at>=${since.toISOString()}::timestamptz
          and m.author_role='student' and m.help_context is not null and m.video_second is not null and m.created_at>=${since.toISOString()}::timestamptz group by c.lesson_id,2`)
              : Promise.resolve([]),
          ])
        const [blocks, structures] = ids.length
          ? await Promise.all([
              tx
                .select({
                  id: lessonBlocks.id,
                  lessonId: lessonBlocks.lessonId,
                  kind: lessonBlocks.kind,
                  revision: lessonBlocks.contentRevision,
                  content: lessonBlocks.content,
                })
                .from(lessonBlocks)
                .where(and(inArray(lessonBlocks.lessonId, ids), isNull(lessonBlocks.archivedAt))),
              tx.select().from(lessonStructures).where(inArray(lessonStructures.lessonId, ids)),
            ])
          : [[], []]
        const required = lessonRows.flatMap((lesson) => {
          const local = blocks.filter((block) => block.lessonId === lesson.lessonId),
            stored = structures.find((row) => row.lessonId === lesson.lessonId)
          const structure = playbackLessonStructure(
            { id: lesson.lessonId, title: lesson.title, blocks: local },
            stored ?? null,
          )
          return local.flatMap((block) => {
            if (block.content.kind !== 'materials') return []
            const itemIds = block.content.items
              .filter(
                (item) =>
                  item.kind === 'file' &&
                  isRequiredMaterialItem(structure.sections, block.id, item.id),
              )
              .map((item) => item.id)
            return itemIds.length
              ? [
                  {
                    lessonId: lesson.lessonId,
                    blockId: block.id,
                    revision: block.revision,
                    itemIds,
                  },
                ]
              : []
          })
        })
        let downloads: readonly { lessonId: string; people: number }[] = []
        if (required.length) {
          const blockKeys = sql.join(
            required.map((entry) => sql`${entry.blockId}::uuid`),
            sql`,`,
          )
          const misplaced = sql.join(
            required.map(
              (entry) =>
                sql`(p.block_id=${entry.blockId}::uuid and p.lesson_id<>${entry.lessonId}::uuid)`,
            ),
            sql` or `,
          )
          const [provenance] = await tx.execute<{ missing: boolean; invalid: boolean }>(sql`
          select coalesce(bool_or(b.subject_id is null),false) as missing,
            coalesce(bool_or(p.account_id is distinct from b.creator_account_snapshot_id or (${misplaced})),false) as invalid
          from ${lessonBlockProgress} p left join ${learningLessonSubjects} b on b.subject_id=p.user_id and b.lesson_id=p.lesson_id where p.block_id in(${blockKeys})`)
          if (provenance?.missing) throw new LearningSubjectClassificationRequiredError()
          if (provenance?.invalid) throw new LearningConflictError()
          const downloaded = sql.join(
            required.map(
              (
                entry,
              ) => sql`(p.block_id=${entry.blockId}::uuid and p.lesson_id=${entry.lessonId}::uuid and p.revision=${entry.revision} and
          jsonb_typeof(p.answers->'downloadedMaterialItemIds')='array' and p.answers->'downloadedMaterialItemIds' ?| array[${sql.join(
            entry.itemIds.map((id) => sql`${id}`),
            sql`,`,
          )}]::text[])`,
            ),
            sql` or `,
          )
          const rows = await tx.execute<{ lessonId: string; people: number }>(sql`
          select p.lesson_id as "lessonId",count(distinct(b.subject_kind,p.user_id))::int as people from ${lessonBlockProgress} p
          join ${learningLessonSubjects} b on b.subject_id=p.user_id and b.lesson_id=p.lesson_id and b.creator_account_snapshot_id=p.account_id
          join ${lessonCompletions} c on c.user_id=p.user_id and c.lesson_id=p.lesson_id and c.course_id=${courseId}
          where ${downloaded} group by p.lesson_id`)
          downloads = [...rows]
        }
        const total = people[0],
          starters = healthCount(Number(total?.starters ?? 0)),
          eligible = healthSubsetCount(Number(total?.eligible ?? 0), Number(total?.starters ?? 0)),
          returned =
            eligible === null
              ? null
              : healthSubsetCount(Number(total?.returned ?? 0), Number(total?.eligible ?? 0))
        const reached = new Map([...reachedRows].map((row) => [row.lessonId, Number(row.people)])),
          completed = new Map([...completedRows].map((row) => [row.lessonId, Number(row.people)])),
          downloaded = new Map(downloads.map((row) => [row.lessonId, Number(row.people)]))
        const questions = new Map(
          [...questionRows].map((row) => [
            row.lessonId,
            healthCount(Number(row.people)) === null ? null : Number(row.questions),
          ]),
        )
        const busiest = new Map<string, { minute: number; questions: number }>()
        for (const row of minuteRows) {
          const questionTotal = questions.get(row.lessonId)
          if (
            healthCount(Number(row.people)) === null ||
            questionTotal == null ||
            healthSubsetCount(Number(row.questions), questionTotal) === null
          )
            continue
          const current = busiest.get(row.lessonId),
            value = { minute: Number(row.minute), questions: Number(row.questions) }
          if (
            !current ||
            value.questions > current.questions ||
            (value.questions === current.questions && value.minute < current.minute)
          )
            busiest.set(row.lessonId, value)
        }
        const withMaterials = new Set(required.map((entry) => entry.lessonId))
        return {
          courseId: course.id,
          title: course.title,
          starters,
          finishers: [...completedRows].some(
            (row) =>
              healthSubsetCount(Number(finishers[0]?.finishers ?? 0), Number(row.people)) === null,
          )
            ? null
            : healthSubsetCount(Number(finishers[0]?.finishers ?? 0), Number(total?.starters ?? 0)),
          eligibleForReturn: eligible,
          returned,
          returnRate: healthRate(returned, eligible),
          // Native progress stores no global collection-start timestamp. Never invent one from updated_at.
          downloadsSince: null,
          questionsState,
          lessons: lessonRows.map((lesson) => {
            const reachedRaw = reached.get(lesson.lessonId) ?? 0,
              doneRaw = completed.get(lesson.lessonId) ?? 0
            const done =
              healthSubsetCount(doneRaw, reachedRaw) === null
                ? null
                : healthSubsetCount(doneRaw, Number(total?.starters ?? 0))
            return {
              lessonId: lesson.lessonId,
              title: lesson.title,
              moduleTitle: lesson.moduleTitle,
              reached: healthSubsetCount(reachedRaw, Number(total?.starters ?? 0)),
              completed: done,
              completedRate: healthRate(done, starters),
              questions: questions.get(lesson.lessonId) ?? null,
              busiestMinute: busiest.get(lesson.lessonId) ?? null,
              hasMaterials: withMaterials.has(lesson.lessonId),
              downloaded: withMaterials.has(lesson.lessonId)
                ? done === null
                  ? null
                  : healthSubsetCount(downloaded.get(lesson.lessonId) ?? 0, doneRaw)
                : null,
              completedForMaterials: withMaterials.has(lesson.lessonId) ? done : null,
            }
          }),
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
