import { and, asc, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import {
  type LessonFactKind,
  lessonFactKindOfAudience,
} from '../../../domain/learning/legacy-lesson-fact-kind'
import {
  type SkillFacts,
  verificationResults,
} from '../../../domain/ports/learning-repository.port'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import {
  courses,
  lessonBlockProgress,
  activeLessonBlocks as lessonBlocks,
  lessonEvidence,
  lessonSectionProgress,
  lessonStructures,
  lessons,
} from './schema'

export type LearningReportExecutor = Pick<Database, 'select' | 'execute'>
/** Teto jÃ¡ existente: preserva as linhas mais recentes do Mapa. */
const SKILL_FACTS_LIMIT = 2000

export async function readSkillFactsReport(
  db: LearningReportExecutor,
  accountId: string | null,
  userId: string,
  audience: CourseAudience,
  since: Date,
  until: Date,
  qualifiedLessonIds?: readonly string[],
  beforeSql: () => Promise<void> = async () => {},
): Promise<{ facts: SkillFacts; limited: boolean }> {
  const qualified =
    qualifiedLessonIds === undefined ? undefined : inArray(lessons.id, [...qualifiedLessonIds])
  const subjectKind = lessonFactKindOfAudience(audience)
  const published = and(
    eq(courses.audience, audience),
    eq(courses.status, 'published'),
    eq(lessons.isPublished, true),
  )
  await beforeSql()
  const completions = await db
    .select({
      lessonId: lessonSectionProgress.lessonId,
      sectionId: lessonSectionProgress.sectionId,
      completedAt: lessonSectionProgress.completedAt,
    })
    .from(lessonSectionProgress)
    .innerJoin(lessons, eq(lessons.id, lessonSectionProgress.lessonId))
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .where(
      and(
        eq(lessonSectionProgress.subjectKind, subjectKind),
        eq(lessonSectionProgress.userId, userId),
        creatorAccountMatches(lessonSectionProgress.accountId, accountId),
        gte(lessonSectionProgress.completedAt, since),
        lte(lessonSectionProgress.completedAt, until),
        published,
        qualified,
      ),
    )
    // As mais novas ficam quando passa do teto (a semana nunca some).
    .orderBy(desc(lessonSectionProgress.completedAt))
    .limit(SKILL_FACTS_LIMIT + 1)
  await beforeSql()
  // SÃ³ o resultado de cada objetivo sai do banco (o projeto guardado na evidÃªncia fica lÃ¡).
  const verifications = await db
    .select({
      lessonId: lessonEvidence.lessonId,
      sectionId: lessonEvidence.sectionId,
      createdAt: lessonEvidence.createdAt,
      results: sql<unknown>`${lessonEvidence.payload} -> 'results'`,
    })
    .from(lessonEvidence)
    .innerJoin(lessons, eq(lessons.id, lessonEvidence.lessonId))
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .where(
      and(
        eq(lessonEvidence.subjectKind, subjectKind),
        eq(lessonEvidence.userId, userId),
        creatorAccountMatches(lessonEvidence.accountId, accountId),
        eq(lessonEvidence.kind, 'section_project'),
        gte(lessonEvidence.createdAt, since),
        lte(lessonEvidence.createdAt, until),
        published,
        qualified,
      ),
    )
    .orderBy(desc(lessonEvidence.createdAt))
    .limit(SKILL_FACTS_LIMIT + 1)
  return {
    facts: await readSkillFactsFrom(
      db,
      { userId, accountId, subjectKind },
      completions.slice(0, SKILL_FACTS_LIMIT),
      verifications.slice(0, SKILL_FACTS_LIMIT),
      since,
      beforeSql,
    ),
    limited: completions.length > SKILL_FACTS_LIMIT || verifications.length > SKILL_FACTS_LIMIT,
  }
}

/** Existing callers retain their facts-only contract. Native reports also expose the read boundary. */
export async function readSkillFacts(
  db: LearningReportExecutor,
  accountId: string | null,
  userId: string,
  audience: CourseAudience,
  since: Date,
  until: Date,
  qualifiedLessonIds?: readonly string[],
): Promise<SkillFacts> {
  return (
    await readSkillFactsReport(db, accountId, userId, audience, since, until, qualifiedLessonIds)
  ).facts
}

/**
 * Lote 19 (FamÃ­lias e Escolas, contrato `lote-19-area.md`, 6.2): a mesma leitura do Mapa de
 * habilidades, sÃ³ nas aulas pedidas (o `institutions` manda sÃ³ as que estÃ£o no ar) e SEM o filtro
 * da conta e da audiÃªncia: quem decidiu o perfil e as aulas foi o `institutions`, pela polÃ­tica de
 * linha. SÃ³ leitura; o projeto guardado na evidÃªncia fica no banco (sÃ³ sai `payload -> 'results'`).
 */
export async function readSkillFactsInLessons(
  db: LearningReportExecutor,
  input: {
    profileId: string
    lessonIds: readonly string[]
    since: Date
    until: Date
  },
): Promise<SkillFacts> {
  const lessonIds = [...input.lessonIds]
  if (!lessonIds.length)
    return { lessons: [], completions: [], verifications: [], passedBefore: [] }
  const [completions, verifications] = await Promise.all([
    db
      .select({
        lessonId: lessonSectionProgress.lessonId,
        sectionId: lessonSectionProgress.sectionId,
        completedAt: lessonSectionProgress.completedAt,
      })
      .from(lessonSectionProgress)
      .where(
        and(
          eq(lessonSectionProgress.subjectKind, 'learner_profile'),
          eq(lessonSectionProgress.userId, input.profileId),
          inArray(lessonSectionProgress.lessonId, lessonIds),
          gte(lessonSectionProgress.completedAt, input.since),
          lte(lessonSectionProgress.completedAt, input.until),
        ),
      )
      .orderBy(desc(lessonSectionProgress.completedAt))
      .limit(SKILL_FACTS_LIMIT),
    db
      .select({
        lessonId: lessonEvidence.lessonId,
        sectionId: lessonEvidence.sectionId,
        createdAt: lessonEvidence.createdAt,
        results: sql<unknown>`${lessonEvidence.payload} -> 'results'`,
      })
      .from(lessonEvidence)
      .where(
        and(
          eq(lessonEvidence.subjectKind, 'learner_profile'),
          eq(lessonEvidence.userId, input.profileId),
          inArray(lessonEvidence.lessonId, lessonIds),
          eq(lessonEvidence.kind, 'section_project'),
          gte(lessonEvidence.createdAt, input.since),
          lte(lessonEvidence.createdAt, input.until),
        ),
      )
      .orderBy(desc(lessonEvidence.createdAt))
      .limit(SKILL_FACTS_LIMIT),
  ])
  return readSkillFactsFrom(
    db,
    { userId: input.profileId, accountId: null, subjectKind: 'learner_profile' },
    completions,
    verifications,
    input.since,
  )
}

/**
 * O fim comum das duas leituras do Mapa: o "jÃ¡ tinha passado antes" (com a conta sÃ³ quando ela
 * filtra) e as estruturas das aulas lidas.
 */
async function readSkillFactsFrom(
  db: LearningReportExecutor,
  owner: { userId: string; accountId: string | null; subjectKind: LessonFactKind },
  completions: { lessonId: string; sectionId: string; completedAt: Date | null }[],
  verifications: {
    lessonId: string
    sectionId: string | null
    createdAt: Date
    results: unknown
  }[],
  since: Date,
  beforeSql: () => Promise<void> = async () => {},
): Promise<SkillFacts> {
  const { userId, accountId } = owner
  // Objetivo que jÃ¡ tinha passado antes do que foi lido nÃ£o conta de novo. SÃ³ para as partes com
  // alguma aprovaÃ§Ã£o lida; o corte Ã© a verificaÃ§Ã£o mais antiga lida (ou o comeÃ§o do perÃ­odo).
  const passedPairs = new Map<string, { lessonId: string; sectionId: string }>()
  for (const row of verifications)
    if (row.sectionId && verificationResults(row.results).some((r) => r.passed))
      passedPairs.set(`${row.lessonId}:${row.sectionId}`, {
        lessonId: row.lessonId,
        sectionId: row.sectionId,
      })
  const oldest = verifications.at(-1)?.createdAt
  const before = verifications.length === SKILL_FACTS_LIMIT && oldest ? oldest : since
  if (passedPairs.size) await beforeSql()
  const passedBefore = passedPairs.size
    ? [
        ...(await db.execute<{
          lesson_id: string
          section_id: string
          check_id: string | null
        }>(sql`
            select distinct e.lesson_id, e.section_id, r ->> 'checkId' as check_id
              from members.lesson_evidence e
              cross join lateral jsonb_array_elements(
                case when jsonb_typeof(e.payload -> 'results') = 'array'
                  then e.payload -> 'results' else '[]'::jsonb end
              ) r
             where e.user_id = ${userId}::uuid
               and e.subject_kind = ${owner.subjectKind}
               ${accountId === null ? sql`` : sql`and e.account_id = ${accountId}::uuid`}
               and e.kind = 'section_project'
               and e.created_at < ${before.toISOString()}::timestamptz
               and r ->> 'passed' = 'true'
               and (e.lesson_id, e.section_id) in (${sql.join(
                 [...passedPairs.values()].map(
                   (pair) => sql`(${pair.lessonId}::uuid, ${pair.sectionId}::uuid)`,
                 ),
                 sql`, `,
               )})
          `)),
      ].flatMap((row) => {
        return typeof row.lesson_id === 'string' &&
          typeof row.section_id === 'string' &&
          typeof row.check_id === 'string'
          ? [{ lessonId: row.lesson_id, sectionId: row.section_id, checkId: row.check_id }]
          : []
      })
    : []
  const lessonIds = [...new Set([...completions, ...verifications].map((row) => row.lessonId))]
  if (lessonIds.length) await beforeSql()
  const structures = lessonIds.length
    ? await db
        .select({
          lessonId: lessons.id,
          lessonTitle: lessons.title,
          sections: lessonStructures.sections,
        })
        .from(lessonStructures)
        .innerJoin(lessons, eq(lessons.id, lessonStructures.lessonId))
        .where(inArray(lessons.id, lessonIds))
    : []
  return {
    lessons: structures,
    completions: completions.flatMap((row) =>
      row.completedAt
        ? [{ lessonId: row.lessonId, sectionId: row.sectionId, completedAt: row.completedAt }]
        : [],
    ),
    verifications: verifications.flatMap((row) =>
      row.sectionId
        ? [
            {
              lessonId: row.lessonId,
              sectionId: row.sectionId,
              createdAt: row.createdAt,
              results: verificationResults(row.results),
            },
          ]
        : [],
    ),
    passedBefore,
  }
}
export async function readWeeklyTopicsReport(
  db: LearningReportExecutor,
  accountId: string | null,
  userId: string,
  audience: CourseAudience,
  since: Date,
  until: Date,
  qualifiedLessonIds?: readonly string[],
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const rows = await db
    .select({
      lessonId: lessons.id,
      lessonTitle: lessons.title,
      sections: lessonStructures.sections,
      blockId: lessonBlockProgress.blockId,
    })
    .from(lessonBlockProgress)
    .innerJoin(lessons, eq(lessons.id, lessonBlockProgress.lessonId))
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .innerJoin(lessonStructures, eq(lessonStructures.lessonId, lessons.id))
    .innerJoin(
      lessonBlocks,
      and(
        eq(lessonBlocks.id, lessonBlockProgress.blockId),
        eq(lessonBlocks.contentRevision, lessonBlockProgress.revision),
      ),
    )
    .where(
      and(
        eq(lessonBlockProgress.subjectKind, lessonFactKindOfAudience(audience)),
        eq(lessonBlockProgress.userId, userId),
        creatorAccountMatches(lessonBlockProgress.accountId, accountId),
        gte(lessonBlockProgress.updatedAt, since),
        lte(lessonBlockProgress.updatedAt, until),
        eq(courses.audience, audience),
        eq(courses.status, 'published'),
        eq(lessons.isPublished, true),
        qualifiedLessonIds === undefined ? undefined : inArray(lessons.id, [...qualifiedLessonIds]),
      ),
    )
    .orderBy(asc(lessons.sortOrder), asc(lessons.id), asc(lessonBlockProgress.blockId))
    .limit(501)
  const topics = new Map<string, { lessonId: string; lessonTitle: string; topics: string[] }>()
  for (const row of rows.slice(0, 500)) {
    const lesson = topics.get(row.lessonId) ?? {
      lessonId: row.lessonId,
      lessonTitle: row.lessonTitle,
      topics: [],
    }
    for (const section of row.sections.filter((s) => s.blockIds.includes(row.blockId))) {
      const topic = section.objective || section.title
      if (!lesson.topics.includes(topic)) lesson.topics.push(topic)
    }
    topics.set(row.lessonId, lesson)
  }
  return { topics: [...topics.values()], limited: rows.length > 500 }
}

export async function readWeeklyTopics(
  db: LearningReportExecutor,
  accountId: string | null,
  userId: string,
  audience: CourseAudience,
  since: Date,
  until: Date,
  qualifiedLessonIds?: readonly string[],
) {
  return (
    await readWeeklyTopicsReport(db, accountId, userId, audience, since, until, qualifiedLessonIds)
  ).topics
}
