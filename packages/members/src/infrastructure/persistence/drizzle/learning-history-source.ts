import {
  LESSON_HISTORY_FILLABLE_SOURCES,
  LESSON_HISTORY_SOURCES,
  type LessonHistoryLesson,
  type LessonHistorySource,
} from '@sistemazero/core/learning-identity'
import { type SQL, sql } from 'drizzle-orm'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import {
  galleryCopyAttempts,
  learningAttempts,
  learningLessonSubjects,
  lessonBlockProgress,
  lessonBlocks,
  lessonCompletions,
  lessonEvidence,
  lessonNavigation,
  lessonProgress,
  lessonSectionProgress,
  quizAttempts,
  studioLessonBaselines,
  studioLessonBindings,
  studioSubmissions,
} from './schema'

/**
 * The same eleven sources as readLearningLessonSubjects. `account` is set only for the seven
 * sources that assertLearningFactProvenance checks; the native reader decides the rest by binding.
 * Each row is digested by PostgreSQL (UTC, caller's transaction) so large payloads never leave SQL.
 */
interface SourceDefinition {
  /** `from` clause with the legacy row aliased `t`; joins resolve the lesson. */
  from: SQL
  lesson: SQL
  account: SQL
}

const rowDigest = sql.raw(`encode(sha256(convert_to(to_jsonb(t)::text,'UTF8')),'hex')`)
const fillable = new Set<LessonHistorySource>(LESSON_HISTORY_FILLABLE_SOURCES)
const direct = (table: SQL | object, provenance: boolean): SourceDefinition => ({
  from: sql`${table} t`,
  lesson: sql.raw('t.lesson_id'),
  account: sql.raw(provenance ? 't.account_id' : 'null::uuid'),
})

const SOURCES: Record<LessonHistorySource, SourceDefinition> = {
  lessonSectionProgress: direct(lessonSectionProgress, true),
  lessonEvidence: direct(lessonEvidence, true),
  lessonNavigation: direct(lessonNavigation, true),
  lessonBlockProgress: direct(lessonBlockProgress, true),
  learningAttempts: direct(learningAttempts, true),
  lessonCompletions: direct(lessonCompletions, false),
  lessonProgress: direct(lessonProgress, false),
  quizAttempts: direct(quizAttempts, false),
  studioSubmissions: direct(studioSubmissions, true),
  galleryCopyAttempts: {
    from: sql`${galleryCopyAttempts} t inner join ${lessonBlocks} b on b.id=t.block_id`,
    lesson: sql.raw('b.lesson_id'),
    account: sql.raw('null::uuid'),
  },
  studioLessonBindings: {
    from: sql`${studioLessonBindings} t inner join ${studioLessonBaselines} b on b.id=t.baseline_id`,
    lesson: sql.raw('b.lesson_id'),
    account: sql.raw('t.account_id'),
  },
}

type SubjectFilter = (column: SQL) => SQL
const userColumn = sql.raw('t.user_id')
const unbound = (lesson: SQL) =>
  sql`not exists (select 1 from ${learningLessonSubjects} bound where bound.subject_id=t.user_id and bound.lesson_id=${lesson})`

function branch(
  key: LessonHistorySource,
  filter: SubjectFilter,
  onlyUnbound: boolean,
  expectedAccount?: string,
) {
  const source = SOURCES[key]
  const normalized =
    expectedAccount && fillable.has(key)
      ? sql`encode(sha256(convert_to((case when t.account_id is null
        then jsonb_set(to_jsonb(t), '{account_id}', to_jsonb(${expectedAccount}::uuid))
        else to_jsonb(t) end)::text,'UTF8')),'hex')`
      : rowDigest
  return sql`select ${key}::text as source, t.user_id as subject_id, ${source.lesson} as lesson_id, ${rowDigest} as digest, ${source.account} as account${expectedAccount ? sql`, ${normalized} as expected_digest` : sql``} from ${source.from} where ${filter(userColumn)}${onlyUnbound ? sql` and ${unbound(source.lesson)}` : sql``}`
}

function facts(filter: SubjectFilter, onlyUnbound: boolean, expectedAccount?: string) {
  return sql`select f.* from (${sql.join(
    LESSON_HISTORY_SOURCES.map((key) => branch(key, filter, onlyUnbound, expectedAccount)),
    sql` union all `,
  )}) f`
}

/** Bounded cohort: each source walks its user_id-leading index and stops after `limit` subjects. */
function cohort(after: string | null, limit: number) {
  return sql`select c.subject_id from (${sql.join(
    LESSON_HISTORY_SOURCES.map((key) => {
      const source = SOURCES[key]
      return sql`(select t.user_id as subject_id from ${source.from} where ${after ? sql`t.user_id > ${after}::uuid` : sql`true`} and ${unbound(source.lesson)} group by t.user_id order by t.user_id limit ${limit})`
    }),
    sql` union `,
  )}) c order by c.subject_id limit ${limit}`
}

const countColumns = sql.raw(
  LESSON_HISTORY_SOURCES.map(
    (key) => `count(*) filter (where u.source='${key}')::int as "count_${key}"`,
  ).join(', '),
)

const lessonFilter = (ids: readonly string[]) =>
  sql`and u.lesson_id in (${sql.join(
    ids.map((id) => sql`${id}::uuid`),
    sql`, `,
  )})`

/** Per (subject, lesson) summary with a SQL hash of sorted row digests. */
function summary(facts: SQL, extraWhere: SQL = sql``, transformation = false) {
  return sql`select u.subject_id as "subjectId", u.lesson_id as "lessonId", ${countColumns},
      count(*) filter (where u.source='lessonEvidence' and u.account is null)::int as "nullLessonEvidence",
      count(*) filter (where u.source='studioSubmissions' and u.account is null)::int as "nullStudioSubmissions",
      coalesce((array_agg(distinct u.account order by u.account) filter (where u.account is not null))[1:64], '{}'::uuid[]) as "provenanceAccounts",
      encode(sha256(convert_to(jsonb_agg(jsonb_build_array(u.source,u.digest) order by u.source,u.digest)::text,'UTF8')),'hex') as "sourceHash"
      ${transformation ? sql`, encode(sha256(convert_to(jsonb_agg(jsonb_build_array(u.source,u.expected_digest) order by u.source,u.expected_digest)::text,'UTF8')),'hex') as "expectedAfterHash"` : sql``}
    from (${facts}) u where true ${extraWhere}
    group by u.subject_id, u.lesson_id
    order by u.subject_id, u.lesson_id`
}

type SummaryRow = Record<string, unknown> & {
  subjectId: string
  lessonId: string
  nullLessonEvidence: number
  nullStudioSubmissions: number
  provenanceAccounts: string[] | string
  sourceHash: string
}

function parseUuidArray(value: string[] | string): string[] {
  if (Array.isArray(value)) return value
  const inner = value.replace(/^\{|\}$/g, '')
  return inner ? inner.split(',') : []
}

function toLesson(row: SummaryRow): LessonHistoryLesson {
  return {
    lessonId: row.lessonId,
    counts: Object.fromEntries(
      LESSON_HISTORY_SOURCES.map((key) => [key, Number(row[`count_${key}`])]),
    ) as LessonHistoryLesson['counts'],
    nullProvenance: {
      lessonEvidence: Number(row.nullLessonEvidence),
      studioSubmissions: Number(row.nullStudioSubmissions),
    },
    provenanceAccounts: parseUuidArray(row.provenanceAccounts),
    sourceHash: row.sourceHash,
  }
}

function group(rows: SummaryRow[]) {
  const subjects = new Map<string, LessonHistoryLesson[]>()
  for (const row of rows) {
    const list = subjects.get(row.subjectId) ?? []
    list.push(toLesson(row))
    subjects.set(row.subjectId, list)
  }
  return subjects
}

const inSubjects = (ids: readonly string[]) => (column: SQL) =>
  sql`${column} in (${sql.join(
    ids.map((id) => sql`${id}::uuid`),
    sql`, `,
  )})`

/** One statement: the bounded cohort of subjects and the summary of their unbound lessons. */
export async function readLessonHistorySource(
  tx: ConversationHistoryTransaction,
  input: { after: string | null; limit: number },
) {
  const rows = await tx.execute<SummaryRow>(sql`
    with cohort as materialized (${cohort(input.after, input.limit)})
    ${summary(facts((column) => sql`${column} in (select subject_id from cohort)`, true))}`)
  return group(Array.from(rows))
}

/** Current unbound summary of several subjects (preview), in the caller's snapshot. */
export async function readLessonHistorySubjects(
  tx: ConversationHistoryTransaction,
  subjectIds: readonly string[],
) {
  if (!subjectIds.length) return new Map<string, LessonHistoryLesson[]>()
  const rows = await tx.execute<SummaryRow>(summary(facts(inSubjects(subjectIds), true)))
  return group(Array.from(rows))
}

/** Live recheck of one subject's lessons, inside the caller's locks and snapshot. */
export async function readLessonHistorySubject(
  tx: ConversationHistoryTransaction,
  subjectId: string,
  lessonIds: readonly string[],
) {
  return readSubject(tx, subjectId, lessonIds, true)
}

/** All facts (bound or not) of a subject's lessons: the effect hash after the fill. */
export async function readLessonHistoryFacts(
  tx: ConversationHistoryTransaction,
  subjectId: string,
  lessonIds: readonly string[],
) {
  return readSubject(tx, subjectId, lessonIds, false)
}

/** Raw and sole authorized post-state share ONE statement snapshot, before any write can wait. */
export async function readLessonHistoryTransformation(
  tx: ConversationHistoryTransaction,
  subjectId: string,
  lessonIds: readonly string[],
  creator: string,
) {
  const result = new Map<string, { before: LessonHistoryLesson; expectedAfterHash: string }>()
  if (!lessonIds.length) return result
  const rows = await tx.execute<SummaryRow & { expectedAfterHash: string }>(
    summary(facts(inSubjects([subjectId]), true, creator), lessonFilter(lessonIds), true),
  )
  for (const row of rows)
    result.set(row.lessonId, { before: toLesson(row), expectedAfterHash: row.expectedAfterHash })
  return result
}

async function readSubject(
  tx: ConversationHistoryTransaction,
  subjectId: string,
  lessonIds: readonly string[],
  onlyUnbound: boolean,
): Promise<Map<string, LessonHistoryLesson>> {
  if (!lessonIds.length) return new Map()
  const rows = await tx.execute<SummaryRow>(
    summary(facts(inSubjects([subjectId]), onlyUnbound), lessonFilter(lessonIds)),
  )
  return new Map(Array.from(rows).map((row) => [row.lessonId, toLesson(row)]))
}

/** Objective cutover gate: unbound legacy pairs, per source and overall. Full scan by design. */
export async function readLessonHistoryCoverage(tx: ConversationHistoryTransaction) {
  const [row] = await tx.execute<Record<string, number>>(sql`
    with pairs as materialized (select distinct f.source, f.subject_id, f.lesson_id from (${facts(() => sql`true`, true)}) f)
    select (select count(distinct subject_id) from pairs)::int as "subjects",
      (select count(*) from (select distinct subject_id, lesson_id from pairs) p)::int as "lessons",
      ${sql.raw(
        LESSON_HISTORY_SOURCES.map(
          (key) => `(select count(*) from pairs where source='${key}')::int as "${key}"`,
        ).join(', '),
      )}`)
  return {
    unboundSubjects: Number(row?.subjects ?? 0),
    unboundLessons: Number(row?.lessons ?? 0),
    bySource: Object.fromEntries(
      LESSON_HISTORY_SOURCES.map((key) => [key, Number(row?.[key] ?? 0)]),
    ) as Record<LessonHistorySource, number>,
  }
}
