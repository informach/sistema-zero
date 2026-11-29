import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import type {
  LearningAttemptView,
  LearningBlockProgress,
  LessonSection,
  SectionProgressRecord,
} from '@sistemazero/core/learning'
import {
  isLegacyLessonLayout,
  legacyLessonSections,
  lessonStudioProjectExampleIssues,
  mergeVideoWatchAnswers,
  validateLessonSections,
} from '@sistemazero/core/learning'
import { and, asc, desc, eq, gte, inArray, lt, lte, or, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import {
  type LearningOwner,
  type LearningRepository,
  type SaveLearningProgress,
  type SkillFacts,
  verificationResults,
} from '../../../domain/ports/learning-repository.port'
import type { StudioAuthoringPolicy } from '../../../domain/studio/authoring-policy'
import type { Database } from './db'
import { lockLearningOwner } from './learning-owner-lock'
import { lockLessonStructure } from './lesson-structure'
import {
  courses,
  learningAttempts,
  lessonBlockProgress,
  activeLessonBlocks as lessonBlocks,
  lessonEvidence,
  lessonNavigation,
  lessonSectionProgress,
  lessonStructures,
  lessons,
} from './schema'
import { assertPublishedStudioExamples } from './studio-examples-publication-gate'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const owned = (owner: LearningOwner) =>
  and(
    eq(lessonBlockProgress.userId, owner.userId),
    eq(lessonBlockProgress.accountId, owner.accountId),
  )
function progressView(row: typeof lessonBlockProgress.$inferSelect): LearningBlockProgress {
  return {
    blockId: row.blockId,
    revision: row.revision,
    positionSeconds: row.positionSeconds,
    answers: row.answers,
    hintsUsed: row.hintsUsed,
    attemptsCount: row.attemptsCount,
    result: row.result,
    updatedAt: row.updatedAt.toISOString(),
  }
}
function attemptView(row: typeof learningAttempts.$inferSelect): LearningAttemptView {
  return {
    id: row.id,
    blockId: row.blockId,
    revision: row.revision,
    answers: row.answers,
    hintsUsed: row.hintsUsed,
    result: row.result,
    createdAt: row.createdAt.toISOString(),
  }
}

/** Teto de linhas por leitura do Mapa de habilidades (as mais novas ficam). */
const SKILL_FACTS_LIMIT = 2000

export class DrizzleLearningRepository implements LearningRepository {
  constructor(
    private readonly db: Database,
    private readonly studioPolicy?: StudioAuthoringPolicy,
  ) {}

  async listEvidence(owner: LearningOwner, lessonId: string, beforeId?: string) {
    const scope = and(
      eq(lessonEvidence.userId, owner.userId),
      eq(lessonEvidence.lessonId, lessonId),
    )
    const [cursor] = beforeId
      ? await this.db
          // Preserve PostgreSQL microseconds when comparing the next page.
          .select({
            id: lessonEvidence.id,
            createdAt: sql<string>`${lessonEvidence.createdAt}::text`,
          })
          .from(lessonEvidence)
          .where(and(scope, eq(lessonEvidence.id, beforeId)))
          .limit(1)
      : []
    if (beforeId && !cursor) return []
    const rows = await this.db
      .select({
        id: lessonEvidence.id,
        kind: lessonEvidence.kind,
        blockId: lessonEvidence.blockId,
        sectionId: lessonEvidence.sectionId,
        revision: lessonEvidence.revision,
        createdAt: lessonEvidence.createdAt,
        payload: sql<unknown>`jsonb_build_object('sectionTitle', ${lessonEvidence.payload}->'sectionTitle', 'blockTitle', coalesce(${lessonEvidence.payload}->'definition'->'title', ${lessonEvidence.payload}->'definition'->'initialProject'->'name'), 'score', coalesce(${lessonEvidence.payload}->'score', ${lessonEvidence.payload}->'attempt'->'score'), 'passed', coalesce(${lessonEvidence.payload}->'passed', ${lessonEvidence.payload}->'attempt'->'passed'), 'results', ${lessonEvidence.payload}->'results', 'checks', ${lessonEvidence.payload}->'checks')`,
      })
      .from(lessonEvidence)
      .where(
        and(
          scope,
          cursor
            ? or(
                lt(lessonEvidence.createdAt, sql`${cursor.createdAt}::timestamptz`),
                and(
                  eq(lessonEvidence.createdAt, sql`${cursor.createdAt}::timestamptz`),
                  lt(lessonEvidence.id, cursor.id),
                ),
              )
            : undefined,
        ),
      )
      .orderBy(desc(lessonEvidence.createdAt), desc(lessonEvidence.id))
      .limit(101)
    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))
  }
  async getEvidence(owner: LearningOwner, lessonId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(lessonEvidence)
      .where(
        and(
          eq(lessonEvidence.userId, owner.userId),
          eq(lessonEvidence.lessonId, lessonId),
          eq(lessonEvidence.id, id),
        ),
      )
    return row ? { ...row, createdAt: row.createdAt.toISOString() } : null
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
  private async assertRevision(
    tx: Transaction,
    lessonId: string,
    blockId: string,
    revision: string,
  ) {
    const [block] = await tx
      .select({ revision: lessonBlocks.contentRevision })
      .from(lessonBlocks)
      .where(and(eq(lessonBlocks.id, blockId), eq(lessonBlocks.lessonId, lessonId)))
      .for('share')
    if (!block) throw new LessonNotFoundError()
    if (block.revision !== revision) throw new LearningConflictError()
  }
  async getSectionProgress(
    owner: LearningOwner,
    lessonId: string,
  ): Promise<SectionProgressRecord[]> {
    const rows = await this.db
      .select()
      .from(lessonSectionProgress)
      .where(
        and(
          eq(lessonSectionProgress.userId, owner.userId),
          eq(lessonSectionProgress.accountId, owner.accountId),
          eq(lessonSectionProgress.lessonId, lessonId),
        ),
      )
    return rows.map((r) => ({
      sectionId: r.sectionId,
      revision: r.revision,
      completedAt: r.completedAt?.toISOString() ?? null,
      projectPassed: r.projectPassed,
      objectiveResults: r.objectiveResults ?? null,
    }))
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
      const [structure] = await tx
        .select()
        .from(lessonStructures)
        .where(eq(lessonStructures.lessonId, lessonId))
      if (
        !structure ||
        structure.revision !== structureRevision ||
        records.some((r) => !structure.sections.some((s) => s.id === r.sectionId))
      )
        throw new LearningConflictError()
      for (const b of blockRevisions) await this.assertRevision(tx, lessonId, b.id, b.revision)
      if (evidence)
        await tx
          .insert(lessonEvidence)
          .values({ ...evidence, ...owner, lessonId, createdAt: new Date(evidence.createdAt) })
      for (const r of records) {
        await tx
          .insert(lessonSectionProgress)
          .values({
            ...owner,
            lessonId,
            sectionId: r.sectionId,
            revision: r.revision,
            projectPassed: r.projectPassed,
            completedAt: r.completedAt ? new Date(r.completedAt) : null,
            objectiveResults: r.objectiveResults ?? null,
          })
          .onConflictDoUpdate({
            target: [
              lessonSectionProgress.userId,
              lessonSectionProgress.lessonId,
              lessonSectionProgress.sectionId,
            ],
            set: {
              revision: r.revision,
              completedAt: r.completedAt ? new Date(r.completedAt) : null,
              projectPassed: sql`case when ${lessonSectionProgress.revision} = ${r.revision} then ${lessonSectionProgress.projectPassed} or ${r.projectPassed} else ${r.projectPassed} end`,
              // Só a verificação escreve o último resultado; quem só conclui a parte o mantém
              // (na mesma revisão). Revisão nova: o resultado guardado era de outra regra.
              objectiveResults:
                r.objectiveResults === null
                  ? sql`null`
                  : r.objectiveResults !== undefined
                    ? sql`${JSON.stringify(r.objectiveResults)}::jsonb`
                    : sql`case when ${lessonSectionProgress.revision} = ${r.revision} then ${lessonSectionProgress.objectiveResults} else null end`,
            },
            setWhere: and(
              eq(lessonSectionProgress.accountId, owner.accountId),
              sql`${lessonSectionProgress.completedAt} is null`,
            ),
          })
        // A memória da lista segue a criança DEPOIS de a parte fechar: ela continua verificando
        // (um extra, por exemplo), e a parte concluída nunca é reaberta por isto. Só na mesma
        // revisão, que é a da regra que gerou o resultado.
        if (r.objectiveResults !== undefined)
          await tx
            .update(lessonSectionProgress)
            .set({ objectiveResults: r.objectiveResults })
            .where(
              and(
                eq(lessonSectionProgress.userId, owner.userId),
                eq(lessonSectionProgress.accountId, owner.accountId),
                eq(lessonSectionProgress.lessonId, lessonId),
                eq(lessonSectionProgress.sectionId, r.sectionId),
                eq(lessonSectionProgress.revision, r.revision),
                sql`${lessonSectionProgress.completedAt} is not null`,
              ),
            )
      }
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
    const [navigation, blocks] = await Promise.all([
      this.db
        .select()
        .from(lessonNavigation)
        .where(
          and(
            eq(lessonNavigation.userId, owner.userId),
            eq(lessonNavigation.accountId, owner.accountId),
            eq(lessonNavigation.lessonId, lessonId),
          ),
        )
        .limit(1),
      this.db
        .select()
        .from(lessonBlockProgress)
        .where(and(owned(owner), eq(lessonBlockProgress.lessonId, lessonId))),
    ])
    return { sectionId: navigation[0]?.sectionId ?? null, blocks: blocks.map(progressView) }
  }
  async saveNavigation(
    owner: LearningOwner,
    lessonId: string,
    sectionId: string,
    options?: { opening?: boolean },
  ) {
    await this.withOwner(owner, async (tx) => {
      await lockLessonStructure(tx, lessonId)
      const [structure] = await tx
        .select()
        .from(lessonStructures)
        .where(eq(lessonStructures.lessonId, lessonId))
      let sections = structure?.sections
      if (isLegacyLessonLayout(lessonId, sections)) {
        const blocks = await tx
          .select({ id: lessonBlocks.id, kind: lessonBlocks.kind })
          .from(lessonBlocks)
          .where(eq(lessonBlocks.lessonId, lessonId))
          .orderBy(asc(lessonBlocks.sortOrder))
        sections = legacyLessonSections(lessonId, '', blocks)
      }
      if (!sections?.some((s) => s.id === sectionId)) throw new LearningConflictError()
      await tx
        .insert(lessonNavigation)
        .values({ ...owner, lessonId, sectionId, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: [lessonNavigation.userId, lessonNavigation.lessonId],
          // A abertura pode chegar depois de uma navegação explícita. Conserva a posição
          // válida sob o mesmo lock; só repara uma seção que saiu da publicação.
          set: {
            sectionId: options?.opening
              ? sql`case when ${inArray(
                  lessonNavigation.sectionId,
                  sections.map((s) => s.id),
                )} then ${lessonNavigation.sectionId} else ${sectionId}::uuid end`
              : sectionId,
            updatedAt: new Date(),
          },
          setWhere: eq(lessonNavigation.accountId, owner.accountId),
        })
    })
  }
  async saveProgress(input: SaveLearningProgress) {
    return this.withOwner(input, async (tx) => {
      const p = input.progress
      await this.assertRevision(tx, input.lessonId, p.blockId, p.revision)
      const [current] = await tx
        .select({ answers: lessonBlockProgress.answers, revision: lessonBlockProgress.revision })
        .from(lessonBlockProgress)
        .where(and(owned(input), eq(lessonBlockProgress.blockId, p.blockId)))
      const answers =
        current?.revision === p.revision
          ? mergeVideoWatchAnswers(current.answers, p.answers)
          : p.answers
      // ⚠️ A versão da cena mora em `sceneCheckpoint`/`sceneSequence`. A chave se chamava só
      // `sequence` e colidia com outras respostas no mesmo namespace raso.
      if (input.expectedExperienceSequence !== undefined) {
        const sequence =
          current?.revision === p.revision && typeof current.answers.sceneSequence === 'number'
            ? current.answers.sceneSequence
            : null
        if (sequence !== input.expectedExperienceSequence) throw new LearningConflictError()
      }
      const [row] = await tx
        .insert(lessonBlockProgress)
        .values({
          ...input.progress,
          answers,
          userId: input.userId,
          accountId: input.accountId,
          lessonId: input.lessonId,
          updatedAt: new Date(p.updatedAt),
        })
        .onConflictDoUpdate({
          target: [lessonBlockProgress.userId, lessonBlockProgress.blockId],
          set: {
            revision: p.revision,
            positionSeconds: p.positionSeconds,
            answers,
            hintsUsed: sql`case when ${lessonBlockProgress.revision} = ${p.revision} then greatest(${lessonBlockProgress.hintsUsed}, ${p.hintsUsed}) else ${p.hintsUsed} end`,
            updatedAt: new Date(p.updatedAt),
            result: sql`case when ${lessonBlockProgress.revision} = ${p.revision} then ${lessonBlockProgress.result} else null end`,
            attemptsCount: sql`case when ${lessonBlockProgress.revision} = ${p.revision} then ${lessonBlockProgress.attemptsCount} else 0 end`,
          },
          setWhere: eq(lessonBlockProgress.accountId, input.accountId),
        })
        .returning()
      if (!row) throw new LessonNotFoundError()
      return progressView(row)
    })
  }
  async recordMaterialDownload(
    input: LearningOwner & {
      lessonId: string
      blockId: string
      revision: string
      itemId: string
      at: Date
    },
  ) {
    return this.withOwner(input, async (tx) => {
      await this.assertRevision(tx, input.lessonId, input.blockId, input.revision)
      const [current] = await tx
        .select()
        .from(lessonBlockProgress)
        .where(and(owned(input), eq(lessonBlockProgress.blockId, input.blockId)))
      const answers = current?.revision === input.revision ? current.answers : {}
      const downloaded = Array.isArray(answers.downloadedMaterialItemIds)
        ? answers.downloadedMaterialItemIds.filter((id): id is string => typeof id === 'string')
        : []
      if (downloaded.includes(input.itemId) && current) return progressView(current)
      const [row] = await tx
        .insert(lessonBlockProgress)
        .values({
          userId: input.userId,
          accountId: input.accountId,
          lessonId: input.lessonId,
          blockId: input.blockId,
          revision: input.revision,
          answers: { ...answers, downloadedMaterialItemIds: [...downloaded, input.itemId] },
          positionSeconds: current?.revision === input.revision ? current.positionSeconds : null,
          hintsUsed: current?.revision === input.revision ? current.hintsUsed : 0,
          attemptsCount: current?.revision === input.revision ? current.attemptsCount : 0,
          result: current?.revision === input.revision ? current.result : null,
          updatedAt: input.at,
        })
        .onConflictDoUpdate({
          target: [lessonBlockProgress.userId, lessonBlockProgress.blockId],
          set: {
            revision: input.revision,
            answers: { ...answers, downloadedMaterialItemIds: [...downloaded, input.itemId] },
            updatedAt: input.at,
            result: current?.revision === input.revision ? current?.result : null,
          },
          setWhere: eq(lessonBlockProgress.accountId, input.accountId),
        })
        .returning()
      if (!row) throw new LessonNotFoundError()
      return progressView(row)
    })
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
    return this.withOwner(owner, async (tx) => {
      await this.assertRevision(tx, lessonId, attempt.blockId, attempt.revision)
      const [inserted] = await tx
        .insert(learningAttempts)
        .values({ ...attempt, ...owner, lessonId, createdAt: new Date(attempt.createdAt) })
        .onConflictDoNothing()
        .returning({ id: learningAttempts.id })
      if (!inserted) {
        const [existing] = await tx
          .select()
          .from(learningAttempts)
          .where(
            and(
              eq(learningAttempts.id, attempt.id),
              eq(learningAttempts.userId, owner.userId),
              eq(learningAttempts.accountId, owner.accountId),
              eq(learningAttempts.blockId, attempt.blockId),
            ),
          )
        if (!existing) throw new LessonNotFoundError()
        if (existing.revision !== attempt.revision) throw new LearningConflictError()
        const [row] = await tx
          .select()
          .from(lessonBlockProgress)
          .where(and(owned(owner), eq(lessonBlockProgress.blockId, attempt.blockId)))
        if (!row) throw new LearningConflictError()
        return progressView(row)
      }
      const [row] = await tx
        .insert(lessonBlockProgress)
        .values({
          ...owner,
          lessonId,
          blockId: attempt.blockId,
          revision: attempt.revision,
          positionSeconds: null,
          answers: attempt.answers,
          hintsUsed: attempt.hintsUsed,
          attemptsCount: 1,
          result: attempt.result,
          updatedAt: new Date(attempt.createdAt),
        })
        .onConflictDoUpdate({
          target: [lessonBlockProgress.userId, lessonBlockProgress.blockId],
          set: {
            revision: attempt.revision,
            // ⚠️⚠️ Este `case when` protege a SESSÃO DA CENA de ser atropelada por uma
            // tentativa: a criança mexe na cena (o controlador grava `sceneSequence` e o
            // checkpoint) e uma conferência que chegue depois não pode apagar isso.
            //
            // A condição comparava `answers->>'experienceVersion' = '3'`, chave do modelo
            // ANTERIOR. Com a reescrita das experiências ela deixou de existir, então o `case`
            // era SEMPRE falso e toda tentativa passou a sobrescrever a sessão guardada — a
            // proteção virou letra morta em silêncio. O `saveProgress` acima já tinha sido
            // migrado para `sceneSequence`; este ficou para trás.
            //
            // ⚠️ As DUAS pontas leem a mesma chave de propósito. Mexeu numa, mexa na outra.
            answers: sql`case when ${lessonBlockProgress.revision} = ${attempt.revision} and ${lessonBlockProgress.answers}->>'sceneSequence' is not null then ${lessonBlockProgress.answers} else ${JSON.stringify(attempt.answers)}::jsonb end`,
            hintsUsed: sql`case when ${lessonBlockProgress.revision} = ${attempt.revision} then greatest(${lessonBlockProgress.hintsUsed}, ${attempt.hintsUsed}) else ${attempt.hintsUsed} end`,
            attemptsCount: sql`case when ${lessonBlockProgress.revision} = ${attempt.revision} then ${lessonBlockProgress.attemptsCount} + 1 else 1 end`,
            result: sql`case when ${lessonBlockProgress.revision} = ${attempt.revision} and ${lessonBlockProgress.result}->>'passed' = 'true' then ${lessonBlockProgress.result} else ${JSON.stringify(attempt.result)}::jsonb end`,
            updatedAt: new Date(attempt.createdAt),
          },
          setWhere: eq(lessonBlockProgress.accountId, owner.accountId),
        })
        .returning()
      if (!row) throw new LessonNotFoundError()
      return progressView(row)
    })
  }
  async listAttempts(owner: LearningOwner, lessonId: string) {
    return (
      await this.db
        .select()
        .from(learningAttempts)
        .where(
          and(
            eq(learningAttempts.userId, owner.userId),
            eq(learningAttempts.accountId, owner.accountId),
            eq(learningAttempts.lessonId, lessonId),
          ),
        )
        .orderBy(desc(learningAttempts.createdAt), desc(learningAttempts.id))
        .limit(200)
    ).map(attemptView)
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
