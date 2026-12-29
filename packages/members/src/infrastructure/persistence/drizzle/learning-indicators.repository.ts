import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  indicatorActivation,
  indicatorCount,
  LEARNING_INDICATORS_WEEKS,
  type LearningIndicators,
} from '@sistemazero/core/learning-indicators'
import { type SQL, sql } from 'drizzle-orm'
import { TRIAL_POLICY } from '../../../domain/access-rights/family-trial'
import { PURCHASE_FULFILLMENT_POLICY } from '../../../domain/commerce/purchase-delivery'
import { canonicalLessonIndicatorFact } from './canonical-lesson-indicators'
import type { Database } from './db'
import {
  accessGrants,
  activityAttempts,
  canonicalLearnerProfiles,
  courses,
  entitlements,
  familyTrials,
  gamificationProfiles,
  kidsJourneyEarned,
  learnerBandSnapshots,
  learningConversationMessages,
  learningConversations,
  learningCourseRatings,
  lessonCompletions,
  lessonEvidence,
  lessonProgress,
  lessonQuestionGroupMessages,
  lessonQuestionGroups,
  lessonSectionProgress,
  lessons,
  modules,
  profileAllocations,
  purchaseSourcePeriods,
  usageTimeDays,
} from './schema'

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

function uuidList(ids: readonly string[]): SQL {
  return sql.join(
    ids.map((id) => sql`${id}::uuid`),
    sql`, `,
  )
}

/** `and <coluna> not in (...)` para as contas de teste; vazio quando não há nenhuma. */
function withoutTestAccounts(column: SQL, ids: readonly string[]): SQL {
  if (!ids.length) return sql``
  return sql` and ${column} not in (${uuidList(ids)})`
}

/**
 * Para as tabelas guardadas por pessoa (aula, nota, dúvida): a conta de teste e os perfis de
 * criança dela, pelos elos perfil → conta que o Members já guarda.
 */
function withoutTestPeople(column: SQL, ids: readonly string[]): SQL {
  if (!ids.length) return sql``
  const list = uuidList(ids)
  return sql` and ${column} not in (
    select unnest(array[${list}])
    union select profile_id from ${canonicalLearnerProfiles}
      where creator_account_snapshot_id in (${list})
    union select user_id from ${gamificationProfiles} where account_id in (${list})
    union select user_id from ${kidsJourneyEarned} where account_id in (${list})
    union select user_id from ${usageTimeDays} where account_id in (${list})
  )`
}

function withoutTestConversation(
  alias: 'c' | 'conversation' | 'other_conversation',
  ids: readonly string[],
): SQL {
  if (!ids.length) return sql``
  return sql`and (case when ${sql.raw(`${alias}.subject_kind`)}='adult_account' then ${sql.raw(`${alias}.subject_id`)} not in (${uuidList(ids)}) else coalesce(${sql.raw(`${alias}.creator_account_snapshot_id`)} not in (${uuidList(ids)}),true) end)`
}

type Drop = LearningIndicators['biggestDrops'][number]

/**
 * A maior queda de cada curso com 10 alunos ou mais. Aula com menos de 10 conclusões entra pelo
 * teto (no máximo 9 pessoas), e a queda dela é o mínimo garantido; depois dela não dá mais para
 * comparar, então a conta daquele curso para ali.
 */
export function biggestDrops(
  rows: readonly {
    courseId: string
    courseTitle: string
    lessonId: string
    lessonTitle: string
    completed: number
  }[],
  starters: ReadonlyMap<string, number>,
): Drop[] {
  const best = new Map<string, Drop>()
  let course: string | null = null
  let prior: number | null = null
  for (const row of rows) {
    if (course !== row.courseId) {
      course = row.courseId
      prior = null
    }
    const base = starters.get(row.courseId) ?? 0
    if (base < 10) continue
    const bounded = row.completed < 10
    const rate = Math.min(1, (bounded ? 9 : row.completed) / base)
    if (prior !== null) {
      // O mínimo garantido arredonda para baixo: "pelo menos" nunca promete mais do que houve.
      const points = (prior - rate) * 100
      const drop = (bounded ? Math.floor(points + 1e-9) : Math.round(points)) / 100
      const current = best.get(row.courseId)
      if (drop > 0 && (!current || drop > current.drop))
        best.set(row.courseId, {
          courseId: row.courseId,
          courseTitle: row.courseTitle,
          lessonId: row.lessonId,
          lessonTitle: row.lessonTitle,
          drop,
          atLeast: bounded,
        })
    }
    prior = bounded ? null : rate
  }
  return [...best.values()].sort((a, b) => b.drop - a.drop).slice(0, 10)
}

/**
 * As leituras de aprendizagem dos Indicadores (melhoria do admin, Lote 13). Tudo agregado, com o
 * piso de 10 pessoas; nada por pessoa.
 */
export class DrizzleLearningIndicatorsRepository {
  constructor(private readonly db: Database) {}

  async read(input: {
    from: Date
    to: Date
    now: Date
    /** As contas marcadas como de teste (o BFF manda a lista do Payments). */
    excludeAccountIds: readonly string[]
    /** `null` = todos os cursos; uma lista = só estes (o professor, Lote 16). */
    courseIds?: readonly string[] | null
  }): Promise<LearningIndicators> {
    if (input.courseIds?.length === 0) return this.readSnapshot(this.db, input)
    return this.db.transaction(
      async (tx) => {
        await tx.execute(sql`select set_config('statement_timeout','10000ms',true)`)
        return this.readSnapshot(tx, input)
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  private async readSnapshot(
    db: Pick<Database, 'execute'>,
    input: Parameters<DrizzleLearningIndicatorsRepository['read']>[0],
  ): Promise<LearningIndicators> {
    const courseIds = input.courseIds ?? null
    const window = { from: input.from.toISOString(), to: input.to.toISOString() }
    // Professor sem curso: nada a ler.
    if (courseIds !== null && courseIds.length === 0)
      return {
        window,
        scope: 'meus_cursos',
        parentActivation: { newParents: null, activated: null, rate: null },
        weeklyUsage: [],
        bandCounts: [],
        activitySteps: [],
        courseRatings: [],
        biggestDrops: [],
        questionsAsked: 0,
        questionTopics: [],
      }
    // Só os cursos pedidos (as leituras por curso); as da plataforma inteira não rodam.
    const onlyCourses = (column: SQL) =>
      courseIds === null ? sql`` : sql` and ${column} in (${uuidList(courseIds)})`
    const platformWide = courseIds === null
    const none = Promise.resolve([] as never[])
    const from = sql`${input.from.toISOString()}::timestamptz`
    const to = sql`${input.to.toISOString()}::timestamptz`
    const weeks = weekStarts(input.now, LEARNING_INDICATORS_WEEKS)
    const lastDay = new Date(
      new Date(`${weeks[weeks.length - 1]}T00:00:00.000Z`).getTime() + 6 * 86_400_000,
    )
      .toISOString()
      .slice(0, 10)
    const ids = input.excludeAccountIds
    const now = sql`${input.now.toISOString()}::timestamptz`

    const [
      activation,
      usage,
      bandRows,
      steps,
      ratings,
      lessonRows,
      starters,
      topics,
      asked,
      diagnostics,
      trials,
    ] = await Promise.all([
      // Adultos cujo PRIMEIRO acesso a curso da Família começou no período (quem já tinha e
      // ganhou de novo não é novo); ativou quem abriu ou concluiu uma aula de curso da Família em
      // até 7 dias (a posição guarda só a última abertura, então quem abriu cedo e voltou depois
      // conta pela conclusão).
      !platformWide
        ? none
        : db.execute<{ newParents: number; activated: number; unqualified: number }>(sql`
          with grants as (
            select * from (
              select e.user_id, min(e.granted_at) as granted_at
              from ${entitlements} e
              where e.status <> 'revoked'
                and (e.access_type = 'all_courses' or (e.access_type = 'course' and exists (
                select 1 from ${courses} c
                where c.audience = 'adult' and (c.slug = e.course_ref or c.id::text = e.course_ref))))
                ${withoutTestAccounts(sql`e.user_id`, ids)}
              group by e.user_id
            ) as first_grants
            where granted_at >= ${from}
              and granted_at <= least(${to}, ${now} - interval '7 days')
          )
          , cohort as (
            select g.user_id,
              (exists(select 1 from ${lessonProgress} p join ${courses} c on c.id=p.course_id
                where p.user_id=g.user_id and p.subject_kind='adult_account' and c.audience='adult'
                  and p.updated_at between g.granted_at and g.granted_at+interval '7 days' and ${canonicalLessonIndicatorFact('p', ids)})
               or exists(select 1 from ${lessonCompletions} lc join ${courses} c on c.id=lc.course_id
                where lc.user_id=g.user_id and lc.subject_kind='adult_account' and c.audience='adult'
                  and lc.completed_at between g.granted_at and g.granted_at+interval '7 days' and ${canonicalLessonIndicatorFact('lc', ids)})
               or exists(select 1 from ${lessonEvidence} evidence join ${lessons} l on l.id=evidence.lesson_id join ${courses} c on c.id=l.course_id
                where evidence.user_id=g.user_id and evidence.subject_kind='adult_account' and c.audience='adult'
                  and evidence.created_at between g.granted_at and g.granted_at+interval '7 days' and ${canonicalLessonIndicatorFact('evidence', ids)})
               or exists(select 1 from ${lessonSectionProgress} milestone join ${lessons} l on l.id=milestone.lesson_id join ${courses} c on c.id=l.course_id
                where milestone.user_id=g.user_id and milestone.subject_kind='adult_account' and c.audience='adult'
                  and milestone.completed_at between g.granted_at and g.granted_at+interval '7 days' and ${canonicalLessonIndicatorFact('milestone', ids)})) as activated,
              (exists(select 1 from ${lessonProgress} p join ${courses} c on c.id=p.course_id
                where p.user_id=g.user_id and p.subject_kind='adult_account' and c.audience='adult'
                  and p.updated_at between g.granted_at and g.granted_at+interval '7 days' and not (${canonicalLessonIndicatorFact('p', ids)}))
               or exists(select 1 from ${lessonCompletions} lc join ${courses} c on c.id=lc.course_id
                where lc.user_id=g.user_id and lc.subject_kind='adult_account' and c.audience='adult'
                  and lc.completed_at between g.granted_at and g.granted_at+interval '7 days' and not (${canonicalLessonIndicatorFact('lc', ids)}))) as unknown
            from grants g
          )
          select count(*)::int as "newParents",count(*) filter(where activated)::int as activated,
            count(*) filter(where unknown and not activated)::int as unqualified from cohort`),
      !platformWide
        ? none
        : db.execute<{ week: string; active: number; minutes: number }>(sql`
          select to_char(date_trunc('week', d.day::timestamp), 'YYYY-MM-DD') as week,
            count(distinct d.user_id) filter (where d.seconds > 0)::int as active,
            (coalesce(sum(d.seconds), 0) / 60)::int as minutes
          from ${usageTimeDays} d
          where d.day between ${weeks[0]}::date and ${lastDay}::date
            ${withoutTestAccounts(sql`d.account_id`, ids)}
          group by 1`),
      !platformWide
        ? none
        : db.execute<{ band: AgeBand; children: number }>(sql`
          select s.band, count(*)::int as children from ${learnerBandSnapshots} s
          join ${canonicalLearnerProfiles} cp on cp.profile_id=s.profile_id and cp.deleted_at is null
          where s.band is not null ${withoutTestAccounts(sql`coalesce(cp.creator_account_snapshot_id,'00000000-0000-0000-0000-000000000000'::uuid)`, ids)}
          group by s.band`),
      !platformWide
        ? none
        : db.execute<{ state: string; attempts: number; people: number }>(sql`
          select a.state, count(*)::int as attempts, count(distinct a.profile_id)::int as people from ${activityAttempts} a
          where a.started_at between ${from} and ${to}
            ${withoutTestAccounts(sql`a.creator_account_id`, ids)}
          group by a.state`),
      db.execute<{ courseId: string; title: string; average: string; ratings: number }>(sql`
          select r.course_id as "courseId", c.title, (avg(r.rating_half) / 2.0)::numeric(4, 2) as average,
            count(*)::int as ratings
          from ${learningCourseRatings} r join ${courses} c on c.id = r.course_id
          where true ${withoutTestAccounts(sql`r.creator_account_snapshot_id`, ids)} ${onlyCourses(sql`r.course_id`)}
          group by r.course_id, c.title having count(*) >= 10
          order by average asc limit 50`),
      db.execute<{
        courseId: string
        courseTitle: string
        lessonId: string
        lessonTitle: string
        completed: number
      }>(sql`
          select l.course_id as "courseId", c.title as "courseTitle", l.id as "lessonId",
            l.title as "lessonTitle", coalesce(done.people, 0)::int as completed
          from ${lessons} l
          join ${modules} m on m.id = l.module_id
          join ${courses} c on c.id = l.course_id
          left join (
            select lesson_id, count(distinct (subject_kind,user_id)) as people from ${lessonCompletions} lc
            where ${canonicalLessonIndicatorFact('lc', ids)}
            group by lesson_id
          ) as done on done.lesson_id = l.id
          where l.is_published and c.status = 'published' ${onlyCourses(sql`l.course_id`)}
          order by l.course_id, m.sort_order, l.sort_order`),
      db.execute<{ courseId: string; people: number }>(sql`
          select course_id as "courseId", count(distinct (subject_kind,user_id))::int as people from (
            select p.subject_kind,p.user_id,p.course_id from ${lessonProgress} p where ${canonicalLessonIndicatorFact('p', ids)} ${onlyCourses(sql`p.course_id`)}
            union
            select lc.subject_kind,lc.user_id,lc.course_id from ${lessonCompletions} lc where ${canonicalLessonIndicatorFact('lc', ids)} ${onlyCourses(sql`lc.course_id`)}
          ) as started
          where true
          group by course_id`),
      db.execute<{
        groupId: string
        subject: string
        lessonTitle: string
        courseTitle: string
        questions: number
      }>(sql`
          select g.id as "groupId", g.subject, l.title as "lessonTitle", c.title as "courseTitle",
            count(*)::int as questions
          from ${lessonQuestionGroupMessages} gm
          join ${lessonQuestionGroups} g on g.id = gm.group_id
          join ${learningConversationMessages} m on m.id = gm.message_id
          join ${learningConversations} conversation on conversation.id=m.conversation_id and conversation.course_id=g.course_id and conversation.lesson_id=g.lesson_id
          join ${lessons} l on l.id = g.lesson_id
          join ${courses} c on c.id = g.course_id
          where m.created_at between ${from} and ${to} and m.author_role='student' and m.help_context is not null
            ${withoutTestConversation('conversation', ids)} ${onlyCourses(sql`g.course_id`)}
          group by g.id, g.subject, l.title, c.title
          having count(distinct (conversation.subject_kind,conversation.subject_id))>=10 and (
            (select count(distinct (other_conversation.subject_kind,other_conversation.subject_id)) from ${learningConversationMessages} other_message join ${learningConversations} other_conversation on other_conversation.id=other_message.conversation_id
             where other_message.created_at between ${from} and ${to} and other_conversation.context_type='lesson_section' and other_message.author_role='student' and other_message.help_context is not null
             ${withoutTestConversation('other_conversation', ids)} ${onlyCourses(sql`other_conversation.course_id`)}
             and not exists(select 1 from ${lessonQuestionGroupMessages} other_group where other_group.group_id=g.id and other_group.message_id=other_message.id))
          ) not between 1 and 9
          order by questions desc limit 10`),
      // Todas as perguntas abertas nas aulas no período, com a mesma régua da triagem (Lote 10).
      db.execute<{ questions: number; people: number }>(sql`
          select count(*)::int as questions,count(distinct (c.subject_kind,c.subject_id))::int as people
          from ${learningConversationMessages} m
          join ${learningConversations} c on c.id = m.conversation_id
          where c.context_type = 'lesson_section' and c.lesson_id is not null
            and c.last_message_at >= ${from}
            and m.author_role = 'student' and m.help_context is not null
            and m.created_at between ${from} and ${to}
            ${withoutTestConversation('c', ids)} ${onlyCourses(sql`c.course_id`)}`),
      db.execute<{ facts: number; people: number }>(sql`
        select count(*)::int as facts,count(distinct (subject_kind,user_id))::int as people from (
          select p.subject_kind,p.user_id from ${lessonProgress} p where p.updated_at between ${from} and ${to} and not (${canonicalLessonIndicatorFact('p', [])}) ${withoutTestPeople(sql`p.user_id`, ids)} ${onlyCourses(sql`p.course_id`)}
          union all
          select lc.subject_kind,lc.user_id from ${lessonCompletions} lc where lc.completed_at between ${from} and ${to} and not (${canonicalLessonIndicatorFact('lc', [])}) ${withoutTestPeople(sql`lc.user_id`, ids)} ${onlyCourses(sql`lc.course_id`)}
        ) pending`),
      !platformWide
        ? none
        : db.execute<{ activated: number; used: number; subscribed: number }>(sql`
        with cohort as (
          select distinct t.family_id, t.started_at, t.ends_at, a.profile_id
          from ${familyTrials} t left join ${profileAllocations} a on a.beneficiary_id=t.family_id
            and a.beneficiary_kind='family' and a.source_kind='manual'
          and exists(select 1 from ${accessGrants} g where g.source_kind=a.source_kind
             and g.source_id=a.source_id and g.policy_version=${TRIAL_POLICY})
          where t.started_at between ${from} and ${to} and t.ends_at <= ${now}
          ${withoutTestPeople(sql`coalesce(a.profile_id, t.family_id)`, ids)}
        )
        select count(distinct family_id)::int as activated,
          count(distinct family_id) filter(where exists(
            select 1 from ${usageTimeDays} u where u.user_id=c.profile_id and u.seconds>0
            and u.updated_at>=c.started_at and u.updated_at<c.ends_at))::int as used,
          count(distinct family_id) filter(where exists(
            select 1 from ${accessGrants} g join ${purchaseSourcePeriods} p
              on p.source_id=g.source_id and p.source_kind=g.source_kind and p.base_source_id is null
            where g.beneficiary_kind='family' and g.beneficiary_id=c.family_id
            and g.source_kind='purchase' and g.policy_version=${PURCHASE_FULFILLMENT_POLICY}
            and g.resource='{"kind":"digital_catalog","audience":"family"}'::jsonb
            and p.period_starts_at>=c.started_at and p.period_starts_at<c.ends_at
          ))::int as subscribed from cohort c`),
    ])

    const activationRow = [...activation][0]
    const rawNewParents = Number(activationRow?.newParents ?? 0)
    const rawActivated = Number(activationRow?.activated ?? 0)
    const byWeek = new Map([...usage].map((row) => [String(row.week), row]))
    const starterMap = new Map(
      [...starters].map((row) => [String(row.courseId), Number(row.people)]),
    )

    return {
      window,
      scope: platformWide ? 'tudo' : 'meus_cursos',
      ...(platformWide && trials[0]
        ? {
            familyTrial: {
              activated: indicatorCount(trials[0].activated),
              used: indicatorActivation(trials[0].activated, trials[0].used).activated,
              subscribed: indicatorActivation(trials[0].activated, trials[0].subscribed).activated,
            },
          }
        : {}),
      coverage: {
        version: 2,
        lessonFacts: 'canonical_namespace',
        commercialCohort: 'legacy_entitlements',
        bandHistory: 'new_events_only',
        toolSaves: 'confirmed_cloud_versions',
        unqualifiedLessonFacts:
          (diagnostics[0]?.people ?? 0) >= 10 ? indicatorCount(diagnostics[0]?.facts ?? 0) : null,
        unqualifiedLessonPeople: indicatorCount(diagnostics[0]?.people ?? 0),
      },
      parentActivation:
        (activationRow?.unqualified ?? 0) > 0
          ? { newParents: indicatorCount(rawNewParents), activated: null, rate: null }
          : indicatorActivation(rawNewParents, rawActivated),
      weeklyUsage: platformWide
        ? weeks.map((weekStart) => {
            const row = byWeek.get(weekStart)
            const activeChildren = indicatorCount(Number(row?.active ?? 0))
            return {
              weekStart,
              activeChildren,
              // Os minutos de menos de 10 crianças também não aparecem.
              minutes: activeChildren === null ? null : Number(row?.minutes ?? 0),
            }
          })
        : [],
      bandCounts: [...bandRows].map((row) => ({
        band: row.band,
        children: indicatorCount(Number(row.children)),
      })),
      activitySteps: [...steps].map((row) => ({
        state: String(row.state),
        attempts: indicatorCount(Number(row.people)) === null ? null : Number(row.attempts),
      })),
      courseRatings: [...ratings].map((row) => ({
        courseId: String(row.courseId),
        title: String(row.title),
        average: Number(row.average),
        ratings: Number(row.ratings),
      })),
      biggestDrops: biggestDrops(
        [...lessonRows].map((row) => ({
          courseId: String(row.courseId),
          courseTitle: String(row.courseTitle),
          lessonId: String(row.lessonId),
          lessonTitle: String(row.lessonTitle),
          completed: Number(row.completed),
        })),
        starterMap,
      ),
      questionsAsked:
        Number(asked[0]?.questions ?? 0) === 0
          ? 0
          : (asked[0]?.people ?? 0) >= 10
            ? Number(asked[0]?.questions ?? 0)
            : null,
      questionTopics: [...topics].map((row) => ({
        groupId: String(row.groupId),
        subject: String(row.subject),
        lessonTitle: String(row.lessonTitle),
        courseTitle: String(row.courseTitle),
        questions: Number(row.questions),
      })),
    }
  }
}
