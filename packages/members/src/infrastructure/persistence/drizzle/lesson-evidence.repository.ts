import { and, desc, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm'
import type {
  LessonEvidenceFacts,
  LessonEvidenceLessonRow,
  LessonEvidenceTimelineRow,
} from '../../../domain/lesson-sets/lesson-evidence'
import type { SkillFacts } from '../../../domain/ports/learning-repository.port'
import type { LessonEvidenceReader } from '../../../domain/ports/lesson-evidence-reader.port'
import type { Database } from './db'
import { DrizzleLearningRepository } from './learning.repository'
import {
  courses,
  lessonBlocks,
  lessonCompletions,
  lessonEvidence,
  lessonNavigation,
  lessonStructures,
  lessons,
  modules,
  parentControls,
  quizAttempts,
} from './schema'

const uuidList = (ids: readonly string[]) =>
  sql.join(
    ids.map((id) => sql`${id}::uuid`),
    sql`, `,
  )

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * As leituras da rota das evidências (lote 18, seção 3.3), SÓ `select`, sempre pelo PERFIL e com os
 * índices que já existem: `lesson_completions_user_subject_lesson_uq`, `lesson_evidence_owner_idx (user_id,
 * lesson_id, created_at)`, `quiz_attempts_user_block_idx` e a PK de `lesson_navigation`.
 * - Das verificações do projeto só sai `payload -> 'results'`, e agregado no banco (a primeira vez
 *   que cada objetivo passou e as tentativas até ela): o projeto (`payload.project`) e as regras
 *   (`payload.checks`) nunca saem.
 * - Do quiz saem a melhor nota, se passou, a primeira aprovação e quantas tentativas: as respostas
 *   (`answers`) nunca saem.
 * ⚠️ Mesma leitura defensiva do `skillFacts` (`learning.repository.ts`): `results` que não é lista
 *   vale como lista vazia; item que não é objeto ou sem `checkId` em texto é ignorado.
 */
export class DrizzleLessonEvidenceRepository implements LessonEvidenceReader {
  constructor(private readonly db: Database) {}

  /** E6 ("Feita antes"): só quem a família deixou compartilhar com a escola. */
  async sharingWithSchool(profileIds: readonly string[]): Promise<Set<string>> {
    if (profileIds.length === 0) return new Set()
    const rows = await this.db
      .select({ userId: parentControls.userId })
      .from(parentControls)
      .where(
        and(
          inArray(parentControls.userId, [...profileIds]),
          eq(parentControls.shareJourneyCompletionsWithSchool, true),
        ),
      )
    return new Set(rows.map((row) => row.userId))
  }

  /**
   * Lote 19 (`timelineSince`): três leituras de UM perfil, cada uma com os `limit + 1` mais novos
   * entre `since` e `until`, pelos índices de sempre (`lesson_evidence_owner_idx`,
   * `lesson_completions_user_subject_lesson_uq`, `quiz_attempts_user_block_idx`). Da verificação só sai o
   * `bool_and` dos resultados (`payload -> 'results'`, com o `case jsonb_typeof` do `skillFacts`;
   * sem resultado ou com item que não é objeto, `false`): o projeto, as regras e a dica ficam no
   * banco. Do quiz, só a data e se passou (as respostas ficam).
   */
  async timeline(input: {
    profileId: string
    lessonIds: readonly string[]
    quizBlocks: readonly { blockId: string; lessonId: string }[]
    since: Date
    until: Date
    limit: number
  }): Promise<{ rows: LessonEvidenceTimelineRow[]; cut: boolean }> {
    const lessonIds = [...input.lessonIds]
    if (!lessonIds.length) return { rows: [], cut: false }
    const take = input.limit + 1
    const blockLesson = new Map(input.quizBlocks.map((b) => [b.blockId, b.lessonId]))
    const blockIds = [...blockLesson.keys()]
    const results = sql`case when jsonb_typeof(${lessonEvidence.payload} -> 'results') = 'array' then ${lessonEvidence.payload} -> 'results' else '[]'::jsonb end`
    const [verifications, completions, quizzes] = await Promise.all([
      this.db
        .select({
          lessonId: lessonEvidence.lessonId,
          at: lessonEvidence.createdAt,
          passed: sql<boolean>`coalesce((select bool_and(coalesce(jsonb_typeof(r) = 'object' and r ->> 'passed' = 'true', false)) from jsonb_array_elements(${results}) as r), false)`,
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
        .limit(take),
      this.db
        .select({ lessonId: lessonCompletions.lessonId, at: lessonCompletions.completedAt })
        .from(lessonCompletions)
        .where(
          and(
            eq(lessonCompletions.subjectKind, 'learner_profile'),
            eq(lessonCompletions.userId, input.profileId),
            inArray(lessonCompletions.lessonId, lessonIds),
            gte(lessonCompletions.completedAt, input.since),
            lte(lessonCompletions.completedAt, input.until),
          ),
        )
        .orderBy(desc(lessonCompletions.completedAt))
        .limit(take),
      blockIds.length
        ? this.db
            .select({
              blockId: quizAttempts.blockId,
              at: quizAttempts.createdAt,
              passed: quizAttempts.passed,
            })
            .from(quizAttempts)
            .where(
              and(
                eq(quizAttempts.subjectKind, 'learner_profile'),
                eq(quizAttempts.userId, input.profileId),
                inArray(quizAttempts.blockId, blockIds),
                gte(quizAttempts.createdAt, input.since),
                lte(quizAttempts.createdAt, input.until),
              ),
            )
            .orderBy(desc(quizAttempts.createdAt))
            .limit(take)
        : Promise.resolve([]),
    ])
    const rows: LessonEvidenceTimelineRow[] = [
      ...verifications.map((row) => ({
        at: row.at,
        lessonId: row.lessonId,
        kind: 'verificou' as const,
        passed: row.passed === true,
      })),
      ...completions.map((row) => ({
        at: row.at,
        lessonId: row.lessonId,
        kind: 'concluiu' as const,
        passed: true,
      })),
      ...quizzes.flatMap((row) => {
        const lessonId = blockLesson.get(row.blockId)
        return lessonId
          ? [{ at: row.at, lessonId, kind: 'quiz' as const, passed: row.passed === true }]
          : []
      }),
    ]
    const cut = [verifications, completions, quizzes].some((list) => list.length > input.limit)
    return { rows, cut }
  }

  /** Lote 19 (`skillsSince`): a variante do Mapa de habilidades só nas aulas pedidas. */
  skillFacts(input: {
    profileId: string
    lessonIds: readonly string[]
    since: Date
    until: Date
  }): Promise<SkillFacts> {
    return new DrizzleLearningRepository(this.db).skillFactsInLessons(input)
  }

  async lessons(lessonIds: readonly string[]): Promise<LessonEvidenceLessonRow[]> {
    if (!lessonIds.length) return []
    const ids = [...lessonIds]
    const [rows, quizzes] = await Promise.all([
      this.db
        .select({
          id: lessons.id,
          title: lessons.title,
          isPublished: lessons.isPublished,
          archivedAt: lessons.archivedAt,
          moduleArchivedAt: modules.archivedAt,
          courseId: courses.id,
          status: courses.status,
          audience: courses.audience,
          learner: courses.learner,
          modality: courses.modality,
          sections: lessonStructures.sections,
        })
        .from(lessons)
        .innerJoin(courses, eq(courses.id, lessons.courseId))
        .leftJoin(modules, eq(modules.id, lessons.moduleId))
        .leftJoin(lessonStructures, eq(lessonStructures.lessonId, lessons.id))
        .where(inArray(lessons.id, ids)),
      this.db
        .select({ id: lessonBlocks.id, lessonId: lessonBlocks.lessonId })
        .from(lessonBlocks)
        .where(
          and(
            inArray(lessonBlocks.lessonId, ids),
            eq(lessonBlocks.kind, 'quiz'),
            isNull(lessonBlocks.archivedAt),
          ),
        ),
    ])
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      course: {
        id: row.courseId,
        status: row.status,
        audience: row.audience,
        learner: row.learner,
        modality: row.modality,
      },
      isPublished: row.isPublished,
      archived: row.archivedAt !== null,
      moduleArchived: row.moduleArchivedAt !== null,
      sections: row.sections,
      quizBlockIds: quizzes.filter((quiz) => quiz.lessonId === row.id).map((quiz) => quiz.id),
    }))
  }

  async facts(input: {
    profileIds: readonly string[]
    lessonIds: readonly string[]
    quizBlockIds: readonly string[]
    until: Date
  }): Promise<LessonEvidenceFacts> {
    const profileIds = [...input.profileIds]
    const lessonIds = [...input.lessonIds]
    if (!profileIds.length || !lessonIds.length)
      return { completions: [], verifications: [], passes: [], quizzes: [], opened: [] }
    const until = input.until
    const [completions, verifications, passes, quizzes, opened] = await Promise.all([
      this.db
        .select({
          profileId: lessonCompletions.userId,
          lessonId: lessonCompletions.lessonId,
          completedAt: lessonCompletions.completedAt,
          lastCompletedAt: lessonCompletions.lastCompletedAt,
        })
        .from(lessonCompletions)
        .where(
          and(
            eq(lessonCompletions.subjectKind, 'learner_profile'),
            inArray(lessonCompletions.userId, profileIds),
            inArray(lessonCompletions.lessonId, lessonIds),
            lte(lessonCompletions.completedAt, until),
          ),
        ),
      this.db
        .select({
          profileId: lessonEvidence.userId,
          lessonId: lessonEvidence.lessonId,
          sectionId: lessonEvidence.sectionId,
          count: sql<number>`count(*)::int`.mapWith(Number),
          lastAt: sql<Date>`max(${lessonEvidence.createdAt})`.mapWith(lessonEvidence.createdAt),
        })
        .from(lessonEvidence)
        .where(
          and(
            eq(lessonEvidence.subjectKind, 'learner_profile'),
            inArray(lessonEvidence.userId, profileIds),
            inArray(lessonEvidence.lessonId, lessonIds),
            eq(lessonEvidence.kind, 'section_project'),
            lte(lessonEvidence.createdAt, until),
          ),
        )
        .groupBy(lessonEvidence.userId, lessonEvidence.lessonId, lessonEvidence.sectionId),
      this.passes(profileIds, lessonIds, until),
      input.quizBlockIds.length
        ? this.db
            .select({
              profileId: quizAttempts.userId,
              blockId: quizAttempts.blockId,
              best: sql<number>`max(${quizAttempts.score})::int`.mapWith(Number),
              passed: sql<boolean>`coalesce(bool_or(${quizAttempts.passed}), false)`,
              firstPassedAt:
                sql<Date | null>`min(${quizAttempts.createdAt}) filter (where ${quizAttempts.passed})`.mapWith(
                  quizAttempts.createdAt,
                ),
              attempts: sql<number>`count(*)::int`.mapWith(Number),
            })
            .from(quizAttempts)
            .where(
              and(
                eq(quizAttempts.subjectKind, 'learner_profile'),
                inArray(quizAttempts.userId, profileIds),
                inArray(quizAttempts.blockId, [...input.quizBlockIds]),
                lte(quizAttempts.createdAt, until),
              ),
            )
            .groupBy(quizAttempts.userId, quizAttempts.blockId)
        : Promise.resolve([]),
      this.db
        .select({ profileId: lessonNavigation.userId, lessonId: lessonNavigation.lessonId })
        .from(lessonNavigation)
        .where(
          and(
            eq(lessonNavigation.subjectKind, 'learner_profile'),
            inArray(lessonNavigation.userId, profileIds),
            inArray(lessonNavigation.lessonId, lessonIds),
          ),
        ),
    ])
    return {
      // Revisão da E6: a passada mais nova só quando cabe no corte (depois dele, não se sabe de outra
      // passada até o corte).
      completions: completions.map(({ lastCompletedAt, ...row }) =>
        lastCompletedAt && lastCompletedAt.getTime() <= until.getTime()
          ? { ...row, lastCompletedAt }
          : row,
      ),
      verifications,
      passes,
      quizzes: quizzes.map((row) => ({ ...row, passed: row.passed === true })),
      opened,
    }
  }

  /**
   * Por perfil, aula, parte e objetivo: a primeira vez que passou (`min(created_at)` das verificações
   * em que o resultado do objetivo tem `passed` verdadeiro) e as tentativas até ela (as verificações
   * daquela parte com `created_at` até a primeira aprovação, inclusive). Tudo agregado no banco: só
   * o resultado de cada objetivo é lido, e nenhuma linha de verificação vem inteira ao processo.
   * A data sai em texto ISO (o driver do drizzle não converte datas no SQL cru).
   */
  private async passes(
    profileIds: string[],
    lessonIds: string[],
    until: Date,
  ): Promise<LessonEvidenceFacts['passes']> {
    const rows = await this.db.execute(sql`
      with v as (
        select e.user_id, e.lesson_id, e.section_id, e.created_at,
               case when jsonb_typeof(e.payload -> 'results') = 'array'
                 then e.payload -> 'results' else '[]'::jsonb end as results
          from members.lesson_evidence e
         where e.user_id in (${uuidList(profileIds)})
           and e.subject_kind = 'learner_profile'
           and e.lesson_id in (${uuidList(lessonIds)})
           and e.kind = 'section_project'
           and e.section_id is not null
           and e.created_at <= ${until.toISOString()}::timestamptz
      ),
      firsts as (
        select v.user_id, v.lesson_id, v.section_id, r ->> 'checkId' as check_id,
               min(v.created_at) as passed_at
          from v
          cross join lateral jsonb_array_elements(v.results) r
         where jsonb_typeof(r) = 'object'
           and jsonb_typeof(r -> 'checkId') = 'string'
           and r ->> 'passed' = 'true'
         group by v.user_id, v.lesson_id, v.section_id, r ->> 'checkId'
      )
      select f.user_id::text as user_id, f.lesson_id::text as lesson_id,
             f.section_id::text as section_id, f.check_id,
             to_char(f.passed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as passed_at,
             (select count(*)::int from v
               where v.user_id = f.user_id and v.lesson_id = f.lesson_id
                 and v.section_id = f.section_id and v.created_at <= f.passed_at) as tries
        from firsts f
    `)
    return [...rows].flatMap((raw) => {
      if (!isRecord(raw)) return []
      const { user_id, lesson_id, section_id, check_id, passed_at, tries } = raw
      if (
        typeof user_id !== 'string' ||
        typeof lesson_id !== 'string' ||
        typeof section_id !== 'string' ||
        typeof check_id !== 'string' ||
        typeof passed_at !== 'string'
      )
        return []
      const passedAt = new Date(passed_at)
      if (!Number.isFinite(passedAt.getTime())) return []
      return [
        {
          profileId: user_id,
          lessonId: lesson_id,
          sectionId: section_id,
          checkId: check_id,
          passedAt,
          tries: typeof tries === 'number' ? tries : Number(tries) || 0,
        },
      ]
    })
  }
}
