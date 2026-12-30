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
import { and, eq, gte, lte, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import type { RecordLearningMaterialDownload } from '../../../domain/ports/learning-activity-repository.port'
import type {
  LearningOwner,
  LearningRepository,
  SaveLearningProgress,
  SkillFacts,
} from '../../../domain/ports/learning-repository.port'
import type { StudioAuthoringPolicy } from '../../../domain/studio/authoring-policy'
import type { Database } from './db'
import {
  attemptView,
  readConhecaTemasFeitos,
  readFamilyInterests,
  readLearningAttempts,
  readLearningProgress,
  writeLearningAttempt,
  writeLearningMaterialDownload,
  writeLearningNavigation,
  writeLearningProgress,
} from './learning-activity-store'
import { readLearningEvidence, readLearningEvidenceItem } from './learning-evidence-store'
import { lockLearningOwner } from './learning-owner-lock'
import { readSkillFacts, readSkillFactsInLessons, readWeeklyTopics } from './learning-report-facts'
import {
  lockLessonStructure,
  lockLessonStructureForLearning,
  readLessonStructure,
} from './lesson-structure'
import {
  courses,
  learningAttempts,
  lessonBlockProgress,
  activeLessonBlocks as lessonBlocks,
  lessonStructures,
  lessons,
} from './schema'
import { readSectionProgress, writeSectionProgress } from './section-progress-store'
import { assertPublishedStudioExamples } from './studio-examples-publication-gate'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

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
    return readLessonStructure(this.db, lessonId)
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
  async getFamilyInterests(owner: LearningOwner, courseId: string) {
    return readFamilyInterests(this.db, owner, courseId)
  }
  async listConhecaTemasFeitos(owner: LearningOwner) {
    return readConhecaTemasFeitos(this.db, owner)
  }
  async saveNavigation(
    owner: LearningOwner,
    lessonId: string,
    sectionId: string,
    options?: { opening?: boolean },
  ) {
    await this.withOwner(owner, async (tx) => {
      await lockLessonStructureForLearning(tx, lessonId)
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
          eq(learningAttempts.subjectKind, owner.subjectKind),
          eq(learningAttempts.userId, owner.userId),
          sql`${learningAttempts.accountId} is not distinct from ${owner.accountId}::uuid`,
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
    // This feed addresses real adult accounts; school-only subjects have no account inbox.
    return rows.flatMap((row) => (row.accountId === null ? [] : [row.accountId]))
  }
  skillFacts(
    accountId: string,
    userId: string,
    audience: CourseAudience,
    since: Date,
    until: Date,
  ): Promise<SkillFacts> {
    return readSkillFacts(this.db, accountId, userId, audience, since, until)
  }
  skillFactsInLessons(input: {
    profileId: string
    lessonIds: readonly string[]
    since: Date
    until: Date
  }): Promise<SkillFacts> {
    return readSkillFactsInLessons(this.db, input)
  }
  weeklyTopics(
    accountId: string,
    userId: string,
    audience: CourseAudience,
    since: Date,
    until: Date,
  ) {
    return readWeeklyTopics(this.db, accountId, userId, audience, since, until)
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
