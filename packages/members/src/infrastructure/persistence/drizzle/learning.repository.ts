import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import type {
  LearningAttemptView,
  LessonSection,
  SectionProgressRecord,
} from '@sistemazero/core/learning'
import {
  lessonStudioProjectExampleIssues,
  validateLessonSections,
} from '@sistemazero/core/learning'
import { and, asc, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import type { RecordLearningMaterialDownload } from '../../../domain/ports/learning-activity-repository.port'
import {
  type LearningOwner,
  type LearningRepository,
  type SaveLearningProgress,
  type SkillFacts,
  verificationResults,
} from '../../../domain/ports/learning-repository.port'
import type { StudioAuthoringPolicy } from '../../../domain/studio/authoring-policy'
import type { Database } from './db'
import {
  attemptView,
  readLearningAttempts,
  readLearningProgress,
  writeLearningAttempt,
  writeLearningMaterialDownload,
  writeLearningNavigation,
  writeLearningProgress,
} from './learning-activity-store'
import { readLearningEvidence, readLearningEvidenceItem } from './learning-evidence-store'
import { lockLearningOwner } from './learning-owner-lock'
import { lockLessonStructure } from './lesson-structure'
import {
  courses,
  learningAttempts,
  lessonBlockProgress,
  activeLessonBlocks as lessonBlocks,
  lessonEvidence,
  lessonSectionProgress,
  lessonStructures,
  lessons,
} from './schema'
import { readSectionProgress, writeSectionProgress } from './section-progress-store'
import { assertPublishedStudioExamples } from './studio-examples-publication-gate'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Teto de linhas por leitura do Mapa de habilidades (as mais novas ficam). */
const SKILL_FACTS_LIMIT = 2000

export class DrizzleLearningRepository implements LearningRepository {
  constructor(
    private readonly db: Database,
    private readonly studioPolicy?: StudioAuthoringPolicy,
  ) {}

  async listEvidence(owner: LearningOwner, lessonId: string, beforeId?: string) {
    return readLearningEvidence(this.db, owner, lessonId, beforeId)
  }
  async getEvidence(owner: LearningOwner, lessonId: string, id: string) {
    return readLearningEvidenceItem(this.db, owner, lessonId, id)
  }
  private async withOwner<T>(
    owner: LearningOwner,
    work: (tx: Transaction) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(async (tx) => {
      await lockLearningOwner(tx, owner)
      return work(tx)
    })
  }
  async getSectionProgress(
    owner: LearningOwner,
    lessonId: string,
  ): Promise<SectionProgressRecord[]> {
    return readSectionProgress(this.db, owner, lessonId)
  }
  async saveSectionProgress(
    owner: LearningOwner,
    lessonId: string,
    structureRevision: string,
    records: SectionProgressRecord[],
    blockRevisions: { id: string; revision: string }[],
    evidence?: import('@sistemazero/core/learning').LessonEvidence,
  ) {
    if (!records.length) return
    await this.withOwner(owner, async (tx) => {
      await lockLessonStructure(tx, lessonId)
      await writeSectionProgress(tx, owner, {
        lessonId,
        structureRevision,
        records,
        blockRevisions,
        evidence,
      })
    })
  }
  async getStructure(lessonId: string) {
    const [row] = await this.db
      .select()
      .from(lessonStructures)
      .where(eq(lessonStructures.lessonId, lessonId))
    return row ? { revision: row.revision, sections: row.sections } : null
  }
  async saveStructure(
    lessonId: string,
    expectedRevision: string | null,
    sections: LessonSection[],
  ) {
    return this.db.transaction(async (tx) => {
      await lockLessonStructure(tx, lessonId)
      const [lesson] = await tx.select().from(lessons).where(eq(lessons.id, lessonId))
      if (!lesson) throw new LessonNotFoundError()
      const blocks = await tx.select().from(lessonBlocks).where(eq(lessonBlocks.lessonId, lessonId))
      const invalid = validateLessonSections(sections, blocks)
      if (invalid) throw new ValidationError(invalid)
      // This legacy structural endpoint does not carry an authoring preview/undo document.
      // Refuse destructive retargeting instead of silently dropping private associations.
      const [exampleIssue] = lessonStudioProjectExampleIssues(sections, blocks)
      if (exampleIssue) throw new ValidationError(exampleIssue.message)
      if (lesson.isPublished && sections.some((s) => s.pendingMedia.length))
        throw new ValidationError('Despublique a aula antes de marcar mídias pendentes.')
      const revision = randomUUID()
      if (expectedRevision === null) {
        const [saved] = await tx
          .insert(lessonStructures)
          .values({ lessonId, revision, sections })
          .onConflictDoNothing()
          .returning()
        if (saved) await assertPublishedStudioExamples(tx, lessonId, this.studioPolicy)
        return saved ? { revision, sections } : null
      }
      const [saved] = await tx
        .update(lessonStructures)
        .set({ revision, sections })
        .where(
          and(
            eq(lessonStructures.lessonId, lessonId),
            eq(lessonStructures.revision, expectedRevision),
          ),
        )
        .returning()
      if (saved) await assertPublishedStudioExamples(tx, lessonId, this.studioPolicy)
      return saved ? { revision, sections } : null
    })
  }
  async getProgress(owner: LearningOwner, lessonId: string) {
    return readLearningProgress(this.db, owner, lessonId)
  }
  async saveNavigation(
    owner: LearningOwner,
    lessonId: string,
    sectionId: string,
    options?: { opening?: boolean },
  ) {
    await this.withOwner(owner, async (tx) => {
      await lockLessonStructure(tx, lessonId)
      await writeLearningNavigation(
        tx,
        owner,
        lessonId,
        sectionId,
        options?.opening ?? false,
        new Date(),
      )
    })
  }
  async saveProgress(input: SaveLearningProgress) {
    return this.withOwner(input, (tx) => writeLearningProgress(tx, input, input))
  }
  async recordMaterialDownload(input: LearningOwner & RecordLearningMaterialDownload) {
    return this.withOwner(input, (tx) => writeLearningMaterialDownload(tx, input, input))
  }
  async findAttempt(owner: LearningOwner, id: string) {
    const [row] = await this.db
      .select()
      .from(learningAttempts)
      .where(
        and(
          eq(learningAttempts.id, id),
          eq(learningAttempts.userId, owner.userId),
          eq(learningAttempts.accountId, owner.accountId),
        ),
      )
    return row ? attemptView(row) : null
  }
  async recordAttempt(owner: LearningOwner, lessonId: string, attempt: LearningAttemptView) {
    return this.withOwner(owner, (tx) => writeLearningAttempt(tx, owner, lessonId, attempt))
  }
  async listAttempts(owner: LearningOwner, lessonId: string) {
    return readLearningAttempts(this.db, owner, lessonId)
  }
  async listActiveAccounts(audience: CourseAudience, since: Date, until: Date) {
    const rows = await this.db
      .selectDistinct({ accountId: lessonBlockProgress.accountId })
      .from(lessonBlockProgress)
      .innerJoin(lessons, eq(lessons.id, lessonBlockProgress.lessonId))
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(
        and(
          eq(courses.audience, audience),
          eq(courses.status, 'published'),
          eq(lessons.isPublished, true),
          gte(lessonBlockProgress.updatedAt, since),
          lte(lessonBlockProgress.updatedAt, until),
        ),
      )
    return rows.map((row) => row.accountId)
  }
  async skillFacts(
    accountId: string,
    userId: string,
    audience: CourseAudience,
    since: Date,
    until: Date,
  ): Promise<SkillFacts> {
    const published = and(
      eq(courses.audience, audience),
      eq(courses.status, 'published'),
      eq(lessons.isPublished, true),
    )
    const [completions, verifications] = await Promise.all([
      this.db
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
            eq(lessonSectionProgress.userId, userId),
            eq(lessonSectionProgress.accountId, accountId),
            gte(lessonSectionProgress.completedAt, since),
            lte(lessonSectionProgress.completedAt, until),
            published,
          ),
        )
        // As mais novas ficam quando passa do teto (a semana nunca some).
        .orderBy(desc(lessonSectionProgress.completedAt))
        .limit(SKILL_FACTS_LIMIT),
      // Só o resultado de cada objetivo sai do banco (o projeto guardado na evidência fica lá).
      this.db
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
            eq(lessonEvidence.userId, userId),
            eq(lessonEvidence.accountId, accountId),
            eq(lessonEvidence.kind, 'section_project'),
            gte(lessonEvidence.createdAt, since),
            lte(lessonEvidence.createdAt, until),
            published,
          ),
        )
        .orderBy(desc(lessonEvidence.createdAt))
        .limit(SKILL_FACTS_LIMIT),
    ])
    return this.skillFactsFrom({ userId, accountId }, completions, verifications, since)
  }

  /**
   * Lote 19 (Famílias e Escolas, contrato `lote-19-area.md`, 6.2): a mesma leitura do Mapa de
   * habilidades, só nas aulas pedidas (o `institutions` manda só as que estão no ar) e SEM o filtro
   * da conta e da audiência: quem decidiu o perfil e as aulas foi o `institutions`, pela política de
   * linha. Só leitura; o projeto guardado na evidência fica no banco (só sai `payload -> 'results'`).
   */
  async skillFactsInLessons(input: {
    profileId: string
    lessonIds: readonly string[]
    since: Date
    until: Date
  }): Promise<SkillFacts> {
    const lessonIds = [...input.lessonIds]
    if (!lessonIds.length)
      return { lessons: [], completions: [], verifications: [], passedBefore: [] }
    const [completions, verifications] = await Promise.all([
      this.db
        .select({
          lessonId: lessonSectionProgress.lessonId,
          sectionId: lessonSectionProgress.sectionId,
          completedAt: lessonSectionProgress.completedAt,
        })
        .from(lessonSectionProgress)
        .where(
          and(
            eq(lessonSectionProgress.userId, input.profileId),
            inArray(lessonSectionProgress.lessonId, lessonIds),
            gte(lessonSectionProgress.completedAt, input.since),
            lte(lessonSectionProgress.completedAt, input.until),
          ),
        )
        .orderBy(desc(lessonSectionProgress.completedAt))
        .limit(SKILL_FACTS_LIMIT),
      this.db
        .select({
          lessonId: lessonEvidence.lessonId,
          sectionId: lessonEvidence.sectionId,
          createdAt: lessonEvidence.createdAt,
          results: sql<unknown>`${lessonEvidence.payload} -> 'results'`,
        })
        .from(lessonEvidence)
        .where(
          and(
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
    return this.skillFactsFrom(
      { userId: input.profileId, accountId: null },
      completions,
      verifications,
      input.since,
    )
  }

  /**
   * O fim comum das duas leituras do Mapa: o "já tinha passado antes" (com a conta só quando ela
   * filtra) e as estruturas das aulas lidas.
   */
  private async skillFactsFrom(
    owner: { userId: string; accountId: string | null },
    completions: { lessonId: string; sectionId: string; completedAt: Date | null }[],
    verifications: {
      lessonId: string
      sectionId: string | null
      createdAt: Date
      results: unknown
    }[],
    since: Date,
  ): Promise<SkillFacts> {
    const { userId, accountId } = owner
    // Objetivo que já tinha passado antes do que foi lido não conta de novo. Só para as partes com
    // alguma aprovação lida; o corte é a verificação mais antiga lida (ou o começo do período).
    const passedPairs = new Map<string, { lessonId: string; sectionId: string }>()
    for (const row of verifications)
      if (row.sectionId && verificationResults(row.results).some((r) => r.passed))
        passedPairs.set(`${row.lessonId}:${row.sectionId}`, {
          lessonId: row.lessonId,
          sectionId: row.sectionId,
        })
    const oldest = verifications.at(-1)?.createdAt
    const before = verifications.length === SKILL_FACTS_LIMIT && oldest ? oldest : since
    const passedBefore = passedPairs.size
      ? [
          ...(await this.db.execute(sql`
            select distinct e.lesson_id, e.section_id, r ->> 'checkId' as check_id
              from members.lesson_evidence e
              cross join lateral jsonb_array_elements(
                case when jsonb_typeof(e.payload -> 'results') = 'array'
                  then e.payload -> 'results' else '[]'::jsonb end
              ) r
             where e.user_id = ${userId}::uuid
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
          const r = row as { lesson_id?: unknown; section_id?: unknown; check_id?: unknown }
          return typeof r.lesson_id === 'string' &&
            typeof r.section_id === 'string' &&
            typeof r.check_id === 'string'
            ? [{ lessonId: r.lesson_id, sectionId: r.section_id, checkId: r.check_id }]
            : []
        })
      : []
    const lessonIds = [...new Set([...completions, ...verifications].map((row) => row.lessonId))]
    const structures = lessonIds.length
      ? await this.db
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
  async weeklyTopics(
    accountId: string,
    userId: string,
    audience: CourseAudience,
    since: Date,
    until: Date,
  ) {
    const rows = await this.db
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
          eq(lessonBlockProgress.userId, userId),
          eq(lessonBlockProgress.accountId, accountId),
          gte(lessonBlockProgress.updatedAt, since),
          lte(lessonBlockProgress.updatedAt, until),
          eq(courses.audience, audience),
          eq(courses.status, 'published'),
          eq(lessons.isPublished, true),
        ),
      )
      .orderBy(asc(lessons.sortOrder))
      .limit(500)
    const topics = new Map<string, { lessonId: string; lessonTitle: string; topics: string[] }>()
    for (const row of rows) {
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
    return [...topics.values()]
  }
  async listProfileIdsByAccount(accountId: string, audience: CourseAudience) {
    const rows = await this.db
      .selectDistinct({ userId: lessonBlockProgress.userId })
      .from(lessonBlockProgress)
      .innerJoin(lessons, eq(lessons.id, lessonBlockProgress.lessonId))
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(
        and(
          eq(lessonBlockProgress.accountId, accountId),
          eq(courses.audience, audience),
          eq(courses.status, 'published'),
          eq(lessons.isPublished, true),
        ),
      )
    return rows.map((row) => row.userId)
  }
}
