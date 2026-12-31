import type { ToolConfig } from '@sistemazero/core/course-tools'
import { and, eq, inArray, isNull, sql } from 'drizzle-orm'
import { CourseNotFoundError } from '../../../domain/course/course.errors'
import type { Database } from './db'
import { courses, lessonCompletions, lessons, adultCourseTools as tools } from './schema'

export async function persistGrants(
  tx: Pick<Database, 'insert'>,
  accountId: string,
  courseId: string,
  ids: string[],
  at: Date,
) {
  if (!ids.length) return
  // União atômica. Um salvamento de ficha em paralelo altera só state.
  const incoming = sql`${JSON.stringify(ids)}::jsonb`
  await tx
    .insert(tools)
    .values({ accountId, courseId, state: { children: [] }, unlocked: ids, updatedAt: at })
    .onConflictDoUpdate({
      target: [tools.accountId, tools.courseId],
      set: {
        unlocked: sql`(select jsonb_agg(distinct item) from jsonb_array_elements_text(${tools.unlocked} || ${incoming}) as grants(item))`,
      },
      setWhere: sql`not (${tools.unlocked} @> ${incoming})`,
    })
}

export async function resolveGrants(
  tx: Pick<Database, 'select' | 'insert'>,
  accountId: string,
  courseId: string,
  at: Date,
  required?: string,
) {
  // Trancar apenas o curso. O lado opcional do LEFT JOIN não admite
  // FOR SHARE e o PostgreSQL rejeita o nome com schema em FOR SHARE OF.
  const lockedCourse = tx
    .select({ id: courses.id, config: courses.courseTools })
    .from(courses)
    .where(eq(courses.id, courseId))
    .for('share')
    .as('locked_course')
  const [row] = await tx
    .select({ config: lockedCourse.config, already: tools.unlocked })
    .from(lockedCourse)
    .leftJoin(tools, and(eq(tools.accountId, accountId), eq(tools.courseId, lockedCourse.id)))
  const config = row?.config
  if (required && !config?.enabled.includes(required)) throw new CourseNotFoundError()
  if (!config?.enabled.length) return []
  const already = row?.already ?? []
  const pending = config.enabled.filter((id) => !already.includes(id))
  const ids = pending.flatMap((id) => (config.release[id] ? [config.release[id]] : []))
  const waiting = ids.length
    ? await tx
        .select({ id: lessons.id })
        .from(lessons)
        .leftJoin(
          lessonCompletions,
          and(
            eq(lessonCompletions.lessonId, lessons.id),
            eq(lessonCompletions.courseId, courseId),
            eq(lessonCompletions.userId, accountId),
            eq(lessonCompletions.subjectKind, 'adult_account'),
          ),
        )
        .where(
          and(
            inArray(lessons.id, ids),
            eq(lessons.courseId, courseId),
            isNull(lessons.archivedAt),
            eq(lessons.isPublished, true),
            isNull(lessonCompletions.id),
          ),
        )
    : []
  const grants = pending.filter((id) => !waiting.some((l) => l.id === config.release[id]))
  await persistGrants(tx, accountId, courseId, grants, at)
  return [...already, ...grants]
}

// Sob o bloqueio do curso. Uma troca de aula antes da próxima visita não pode
// apagar o direito de quem já a tinha concluído quando o bônus entrou no ar.
export async function grantPastCompletions(
  tx: Pick<Database, 'execute'>,
  courseId: string,
  before: ToolConfig | null | undefined,
  after: ToolConfig,
  at: Date,
) {
  for (const tool of after.enabled) {
    const lessonId = after.release[tool]
    if (!lessonId || lessonId === before?.release[tool]) continue
    await tx.execute(sql`
 insert into ${tools} as saved (account_id,course_id,state,unlocked,updated_at)
 select user_id,course_id,'{"children":[]}'::jsonb,jsonb_build_array(${tool}::text),${at.toISOString()}::timestamptz
 from ${lessonCompletions} where course_id=${courseId} and lesson_id=${lessonId} and subject_kind='adult_account'
 order by user_id
 on conflict(account_id,course_id) do update set unlocked=saved.unlocked || excluded.unlocked
 where not (saved.unlocked @> excluded.unlocked)
 `)
  }
}
