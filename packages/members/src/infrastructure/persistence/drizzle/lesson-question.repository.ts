import {
  LESSON_QUESTION_WEEKS,
  type LessonQuestionDecision,
  type LessonQuestionGroupView,
  type LessonQuestionLesson,
  type LessonQuestionPage,
  type LessonQuestionPageInput,
  type LessonQuestionView,
  lessonQuestionCursorFor,
  secondsWindow,
} from '@sistemazero/core/lesson-questions'
import { and, desc, eq, inArray, isNotNull, isNull, or, type SQL, sql } from 'drizzle-orm'
import type {
  LessonQuestionPerson,
  LessonQuestionRepository,
} from '../../../domain/ports/lesson-question-repository.port'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { editorialItems } from './editorial.schema'
import {
  learningConversations as conversations,
  courses,
  lessonQuestionGroupMessages as groupMessages,
  lessonQuestionGroups as groups,
  lessons,
  learningConversationMessages as messages,
} from './schema'

type Executor = Pick<Database, 'select' | 'update' | 'insert' | 'delete' | 'execute'>

function iso(value: unknown): string {
  return (value instanceof Date ? value : new Date(String(value))).toISOString()
}

function isUniqueViolation(error: unknown): boolean {
  const code = (value: unknown) =>
    value && typeof value === 'object' && 'code' in value ? String(value.code) : null
  return (
    code(error) === '23505' ||
    code(error && typeof error === 'object' && 'cause' in error ? error.cause : null) === '23505'
  )
}

/** As segundas-feiras (em São Paulo) das últimas `weeks` semanas, a mais antiga primeiro. */
function weekStarts(now: Date, weeks: number): string[] {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
  const day = new Date(`${today}T00:00:00.000Z`)
  const monday = new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * 86_400_000)
  return Array.from({ length: weeks }, (_, index) =>
    new Date(monday.getTime() - (weeks - 1 - index) * 7 * 86_400_000).toISOString().slice(0, 10),
  )
}

/**
 * As perguntas: as mensagens da pessoa que ABRIRAM uma pergunta na parte da aula (vieram com o
 * contexto da aula). A resposta dela numa conversa ("valeu!") não tem contexto e não conta.
 * O filtro pela última mensagem da conversa usa o índice que já existe e limita a leitura às
 * conversas do período, antes de olhar as mensagens.
 */
const questionWhere = (lessonId: string | null, since: Date | SQL): SQL => {
  const bound = since instanceof Date ? sql`${since.toISOString()}::timestamptz` : since
  return sql`
  c.context_type = 'lesson_section' and c.last_message_at >= ${bound}
  and m.author_role = 'student' and m.help_context is not null and m.created_at >= ${bound}
  ${lessonId ? sql`and c.lesson_id = ${lessonId}` : sql`and c.lesson_id is not null`}`
}

/** Quantos grupos a tela de uma aula mostra (os mais novos primeiro). */
const GROUPS_PER_LESSON = 100

export class DrizzleLessonQuestionRepository implements LessonQuestionRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  private read<T>(
    run: (tx: Parameters<Parameters<Database['transaction']>[0]>[0]) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(
      async (tx) => {
        await assertCanonicalConversationSource(tx)
        return run(tx)
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  private async aggregate(executor: Executor, where: SQL): Promise<LessonQuestionLesson[]> {
    const rows = await executor.execute<Record<string, unknown>>(sql`
      select c.lesson_id as "lessonId", l.title as "lessonTitle", c.course_id as "courseId",
        co.title as "courseTitle", c.audience as "audience", count(*)::int as total,
        count(*) filter (where g.message_id is null)::int as open,
        min(m.created_at) filter (where g.message_id is null) as "oldestOpenAt"
      from ${messages} m
      join ${conversations} c on c.id = m.conversation_id
      join ${lessons} l on l.id = c.lesson_id
      join ${courses} co on co.id = c.course_id
      left join ${groupMessages} g on g.message_id = m.id
      where ${where}
      group by c.lesson_id, l.title, c.course_id, co.title, c.audience
      order by open desc, "oldestOpenAt" asc nulls last, l.title asc
      limit 200`)
    return [...rows].map((row) => ({
      lessonId: String(row.lessonId),
      lessonTitle: String(row.lessonTitle),
      courseId: String(row.courseId),
      courseTitle: String(row.courseTitle),
      audience: row.audience === 'kids' ? 'kids' : 'adult',
      total: Number(row.total),
      open: Number(row.open),
      oldestOpenAt: row.oldestOpenAt ? iso(row.oldestOpenAt) : null,
    }))
  }

  async lessons(input: {
    since: Date
    audience: 'kids' | 'adult' | null
    courseIds?: readonly string[] | null
  }) {
    const courseIds = input.courseIds ?? null
    if (courseIds !== null && courseIds.length === 0) return this.read(async () => [])
    const onlyCourses =
      courseIds === null
        ? sql``
        : sql`and c.course_id in (${sql.join(
            courseIds.map((id) => sql`${id}::uuid`),
            sql`, `,
          )})`
    return this.read((tx) =>
      this.aggregate(
        tx,
        sql`${questionWhere(null, input.since)} ${input.audience ? sql`and c.audience = ${input.audience}` : sql``} ${onlyCourses}`,
      ),
    )
  }

  async lesson(lessonId: string, since: Date): Promise<LessonQuestionLesson | null> {
    return this.read(async (tx) => {
      const [counted] = await this.aggregate(tx, questionWhere(lessonId, since))
      if (counted) return counted
      // Aula sem pergunta no período: os fatos dela, com zero.
      const [row] = await tx
        .select({
          lessonId: lessons.id,
          lessonTitle: lessons.title,
          courseId: courses.id,
          courseTitle: courses.title,
          audience: courses.audience,
        })
        .from(lessons)
        .innerJoin(courses, eq(courses.id, lessons.courseId))
        .where(eq(lessons.id, lessonId))
      return row ? { ...row, total: 0, open: 0, oldestOpenAt: null } : null
    })
  }

  async questions(
    lessonId: string,
    since: Date,
    page: LessonQuestionPageInput,
  ): Promise<LessonQuestionPage> {
    return this.read(async (tx) => {
      const cursor = page.after
      const after = cursor
        ? cursor.videoSecond === null
          ? sql`and m.video_second is null and (m.created_at,m.id)>(${cursor.createdAt}::timestamptz,${cursor.messageId}::uuid)`
          : sql`and (m.video_second>${cursor.videoSecond} or m.video_second is null or (m.video_second=${cursor.videoSecond} and (m.created_at,m.id)>(${cursor.createdAt}::timestamptz,${cursor.messageId}::uuid)))`
        : sql``
      const rows = await tx.execute<Record<string, unknown>>(sql`
      select m.id as "messageId", c.id as "conversationId",
        m.help_context->>'sectionTitle' as "sectionTitle", left(m.body, 600) as body,
        m.video_second as "videoSecond", to_char(m.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt",
        exists (
          select 1 from ${messages} r
          where r.conversation_id = m.conversation_id and r.author_role = 'teacher'
            and r.sequence > m.sequence
        ) as answered,
        g.group_id as "groupId"
      from ${messages} m
      join ${conversations} c on c.id = m.conversation_id
      left join ${groupMessages} g on g.message_id = m.id
      where ${questionWhere(lessonId, since)} ${after}
      order by m.video_second asc nulls last, m.created_at asc,m.id asc
      limit ${page.limit + 1}`)
      const items: LessonQuestionView[] = [...rows].slice(0, page.limit).map((row) => ({
        messageId: String(row.messageId),
        conversationId: String(row.conversationId),
        sectionTitle: row.sectionTitle === null ? null : String(row.sectionTitle),
        body: String(row.body),
        videoSecond: row.videoSecond === null ? null : Number(row.videoSecond),
        createdAt: String(row.createdAt),
        answered: Boolean(row.answered),
        groupId: row.groupId === null ? null : String(row.groupId),
      }))
      const last = items.at(-1)
      return {
        items,
        nextCursor:
          rows.length > page.limit && last ? lessonQuestionCursorFor(lessonId, last) : null,
      }
    })
  }

  private async views(executor: Executor, where: SQL): Promise<LessonQuestionGroupView[]> {
    const rows = await executor
      .select({ group: groups, publishedAt: editorialItems.publishedAt })
      .from(groups)
      .leftJoin(editorialItems, eq(editorialItems.id, groups.editorialItemId))
      .where(where)
      .orderBy(desc(groups.createdAt))
      .limit(GROUPS_PER_LESSON)
    if (rows.length === 0) return []
    const ids = rows.map((row) => row.group.id)
    const counts = await executor
      .select({ groupId: groupMessages.groupId, count: sql<number>`count(*)::int` })
      .from(groupMessages)
      .where(inArray(groupMessages.groupId, ids))
      .groupBy(groupMessages.groupId)
    // As semanas mostradas começam numa segunda-feira de São Paulo; a contagem começa nela também.
    const weeks = weekStarts(this.clock(), LESSON_QUESTION_WEEKS)
    const firstMonday = sql`(${weeks[0]}::date::timestamp at time zone 'America/Sao_Paulo')`
    const perWeek = await executor.execute<{ groupId: string; week: string; count: number }>(sql`
      select g.id as "groupId",
        to_char(date_trunc('week', m.created_at at time zone 'America/Sao_Paulo'), 'YYYY-MM-DD') as week,
        count(*)::int as count
      from ${groups} g
      join ${conversations} c on c.lesson_id = g.lesson_id
      join ${messages} m on m.conversation_id = c.id
      where g.id in (${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`, `,
      )})
        and ${questionWhere(null, firstMonday)}
        and (g.start_second is null or m.video_second between g.start_second and g.end_second)
      group by g.id, 2`)
    const byWeek = new Map(
      [...perWeek].map((row) => [`${row.groupId}:${row.week}`, Number(row.count)]),
    )
    return rows.map(({ group, publishedAt }) => ({
      id: group.id,
      lessonId: group.lessonId,
      courseId: group.courseId,
      subject: group.subject,
      startSecond: group.startSecond,
      endSecond: group.endSecond,
      questionCount: counts.find((row) => row.groupId === group.id)?.count ?? 0,
      decision: group.decision,
      decidedBy:
        group.decidedByUserId && group.decidedByName
          ? { userId: group.decidedByUserId, name: group.decidedByName }
          : null,
      decidedAt: group.decidedAt?.toISOString() ?? null,
      editorialItemId: group.editorialItemId,
      publishedAt: publishedAt?.toISOString() ?? null,
      weekly: weeks.map((weekStart) => ({
        weekStart,
        count: byWeek.get(`${group.id}:${weekStart}`) ?? 0,
      })),
      version: group.version,
      createdBy: { userId: group.createdByUserId, name: group.createdByName },
      createdAt: group.createdAt.toISOString(),
    }))
  }

  groups(lessonId: string) {
    return this.read((tx) => this.views(tx, eq(groups.lessonId, lessonId)))
  }

  async group(id: string) {
    return this.read(async (tx) => (await this.views(tx, eq(groups.id, id)))[0] ?? null)
  }

  /** As perguntas pedidas que são desta aula e estão livres (sem grupo, ou já deste grupo). */
  private async eligible(
    executor: Executor,
    lessonId: string,
    ids: readonly string[],
    groupId: string | null,
  ): Promise<{ id: string; second: number | null }[] | null> {
    if (ids.length === 0) return []
    const rows = await executor
      .select({ id: messages.id, second: messages.videoSecond, groupId: groupMessages.groupId })
      .from(messages)
      .innerJoin(conversations, eq(conversations.id, messages.conversationId))
      .leftJoin(groupMessages, eq(groupMessages.messageId, messages.id))
      .where(
        and(
          inArray(messages.id, [...ids]),
          eq(messages.authorRole, 'student'),
          isNotNull(messages.helpContext),
          eq(conversations.contextType, 'lesson_section'),
          eq(conversations.lessonId, lessonId),
        ),
      )
    if (rows.length !== ids.length) return null
    if (rows.some((row) => row.groupId !== null && row.groupId !== groupId)) return null
    return rows.map(({ id, second }) => ({ id, second }))
  }

  private async window(executor: Executor, groupId: string) {
    const rows = await executor
      .select({ second: messages.videoSecond })
      .from(groupMessages)
      .innerJoin(messages, eq(messages.id, groupMessages.messageId))
      .where(eq(groupMessages.groupId, groupId))
    return secondsWindow(rows.map((row) => row.second))
  }

  async createGroup(
    input: { lessonId: string; courseId: string; subject: string; messageIds: readonly string[] },
    by: LessonQuestionPerson,
    now: Date,
  ): Promise<string | null> {
    try {
      return await this.db.transaction(async (tx) => {
        await assertCanonicalConversationSource(tx)
        const found = await this.eligible(tx, input.lessonId, input.messageIds, null)
        if (!found) return null
        const [row] = await tx
          .insert(groups)
          .values({
            courseId: input.courseId,
            lessonId: input.lessonId,
            subject: input.subject,
            ...secondsWindow(found.map((item) => item.second)),
            createdByUserId: by.userId,
            createdByName: by.name,
            createdAt: now,
            updatedAt: now,
          })
          .returning({ id: groups.id })
        if (!row) throw new Error('lesson question group insert returned no row')
        await tx
          .insert(groupMessages)
          .values(found.map((item) => ({ groupId: row.id, messageId: item.id })))
        return row.id
      })
    } catch (error) {
      // Outra pessoa pôs a mesma pergunta em outro grupo ao mesmo tempo.
      if (isUniqueViolation(error)) return null
      throw error
    }
  }

  async updateGroup(
    id: string,
    patch: {
      version: number
      subject?: string
      addMessageIds?: readonly string[]
      removeMessageIds?: readonly string[]
    },
    now: Date,
  ): Promise<'ok' | 'conflict' | 'decided' | 'empty'> {
    try {
      return await this.db.transaction(async (tx) => {
        await assertCanonicalConversationSource(tx)
        const [current] = await tx
          .select({ lessonId: groups.lessonId, decision: groups.decision })
          .from(groups)
          .where(and(eq(groups.id, id), eq(groups.version, patch.version)))
          .for('update')
        if (!current) return 'conflict' as const
        // Depois da decisão o grupo fica como estava: a contagem "antes e depois" depende dele.
        if (current.decision !== null) return 'decided' as const
        if (patch.removeMessageIds?.length)
          await tx
            .delete(groupMessages)
            .where(
              and(
                eq(groupMessages.groupId, id),
                inArray(groupMessages.messageId, [...patch.removeMessageIds]),
              ),
            )
        if (patch.addMessageIds?.length) {
          const found = await this.eligible(tx, current.lessonId, patch.addMessageIds, id)
          if (!found) throw new StaleGroup()
          await tx
            .insert(groupMessages)
            .values(found.map((item) => ({ groupId: id, messageId: item.id })))
            .onConflictDoNothing()
        }
        const [left] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(groupMessages)
          .where(eq(groupMessages.groupId, id))
        if (!left || Number(left.count) === 0) throw new EmptyGroup()
        await tx
          .update(groups)
          .set({
            ...(patch.subject !== undefined ? { subject: patch.subject } : {}),
            ...(await this.window(tx, id)),
            version: sql`${groups.version} + 1`,
            updatedAt: now,
          })
          .where(eq(groups.id, id))
        return 'ok' as const
      })
    } catch (error) {
      if (error instanceof EmptyGroup) return 'empty'
      if (error instanceof StaleGroup || isUniqueViolation(error)) return 'conflict'
      throw error
    }
  }

  async decide(
    id: string,
    version: number,
    decision: LessonQuestionDecision,
    by: LessonQuestionPerson,
    now: Date,
  ): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      await assertCanonicalConversationSource(tx)
      const rows = await tx
        .update(groups)
        .set({
          decision,
          decidedByUserId: by.userId,
          decidedByName: by.name,
          decidedAt: now,
          version: sql`${groups.version} + 1`,
          updatedAt: now,
        })
        .where(and(eq(groups.id, id), eq(groups.version, version), isNull(groups.decision)))
        .returning({ id: groups.id })
      return rows.length > 0
    })
  }

  async linkItem(id: string, editorialItemId: string, now: Date): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      await assertCanonicalConversationSource(tx)
      const rows = await tx
        .update(groups)
        .set({ editorialItemId, updatedAt: now, version: sql`${groups.version} + 1` })
        .where(
          and(
            eq(groups.id, id),
            or(isNull(groups.editorialItemId), eq(groups.editorialItemId, editorialItemId)),
          ),
        )
        .returning({ id: groups.id })
      return rows.length > 0
    })
  }
}

/** Uma pergunta pedida deixou de poder entrar no grupo (desfaz a transação). */
class StaleGroup extends Error {}

/** A mudança deixaria o grupo sem perguntas (desfaz a transação). */
class EmptyGroup extends Error {}
