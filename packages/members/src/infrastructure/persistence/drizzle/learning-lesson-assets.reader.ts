import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { studioArtSlotsIssue } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, desc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  LessonNotFoundError,
  PintaBlockNotFoundError,
  StudioBlockNotFoundError,
} from '../../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../../domain/course/lesson-block'
import { LearningLessonPublicationSchema } from '../../../domain/learning/lesson-publication'
import { sectionProgressRevision } from '../../../domain/learning/section-progress-calculation'
import type {
  LearningLessonAssetsQuery,
  LearningLessonAssetsReader,
} from '../../../domain/ports/learning-lesson-assets-reader.port'
import {
  assertLessonDrawingOwner,
  isCenaVivaExperiment,
  lessonCarryoverProject,
  studioCheckpointSection,
} from '../../../domain/studio/lesson-project-assets'
import { DrizzleCourseRepository } from './course.repository'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import { readQualifiedLearningCourseProgress } from './learning-course-progress.reader'
import { assertLearningLessonPublication, withLearningLessonRead } from './learning-lesson-context'
import { assertStoredLearningStudioBinding } from './learning-studio-binding.repository'
import type { LearningFactCoordinates } from './learning-subject-coordinates'
import { readLessonStructure } from './lesson-structure'
import { withPrivateLearningStorage } from './private-learning-storage'
import { lessonEvidence } from './schema'
import { readStudioLessonBinding } from './studio-lesson-binding.repository'
import { readSubmissionDetail } from './studio-submission-store'

const Query = z.strictObject({
  lessonId: IdentityUuidSchema,
  blockId: IdentityUuidSchema,
  publication: LearningLessonPublicationSchema,
})

/** O catálogo seleciona a cadeia, nunca o namespace. Todos os fatos selecionáveis são qualificados na mesma RR. */
export class DrizzleLearningLessonAssetsReader implements LearningLessonAssetsReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  private read<T>(
    context: LearningStorageContext,
    input: LearningLessonAssetsQuery,
    work: (facts: Awaited<ReturnType<DrizzleLearningLessonAssetsReader['facts']>>) => Promise<T>,
  ) {
    const query = Query.parse(input)
    return withPrivateLearningStorage(() =>
      withLearningLessonRead(
        this.db,
        context,
        query.lessonId,
        this.clock,
        async (tx, owner, { course, identity }) => {
          await assertLearningLessonPublication(tx, query.lessonId, course, query.publication)
          const facts = await this.facts(tx, owner, identity, query)
          return work(facts)
        },
      ),
    )
  }

  private async facts(
    tx: Parameters<Parameters<Database['transaction']>[0]>[0],
    owner: LearningFactCoordinates,
    identity: Parameters<typeof readQualifiedLearningCourseProgress>[1],
    query: LearningLessonAssetsQuery,
  ) {
    const catalogue = new DrizzleCourseRepository(tx),
      lesson = await catalogue.findLessonWithContent(query.lessonId),
      progress = await readQualifiedLearningCourseProgress(tx, identity, query.publication.courseId)
    if (!lesson?.isPublished || lesson.courseId !== progress.course.id)
      throw new LessonNotFoundError()
    const block = lesson.blocks.find((item) => item.id === query.blockId)
    const qualified = (sourceId: string) =>
      progress.modules.some((module) => module.lessons.some((row) => row.id === sourceId))
    const submission = async (blockId: string) => {
      const sourceId = await catalogue.findBlockLessonId(blockId)
      // Só aulas publicadas e qualificadas do mesmo curso; não lê uma linha pela coincidência de UUID.
      if (!sourceId || !qualified(sourceId)) return null
      return readSubmissionDetail(tx, owner, blockId, { kind: 'lesson', lessonId: sourceId })
    }
    return { tx, catalogue, owner, lesson, block, course: progress.course, submission, qualified }
  }

  carryover(
    context: LearningStorageContext,
    query: LearningLessonAssetsQuery,
    kind: 'studio' | 'pinta',
  ) {
    return this.read(
      context,
      query,
      async ({ tx, catalogue, owner, lesson, block, submission, qualified }) => {
        if (block?.content.kind !== kind)
          throw kind === 'studio' ? new StudioBlockNotFoundError() : new PintaBlockNotFoundError()
        const stored =
            kind === 'studio' ? await readStudioLessonBinding(tx, owner, block.id) : null,
          baseline = stored
            ? assertStoredLearningStudioBinding(
                stored,
                { lessonId: lesson.id, blockId: block.id },
                lesson.courseId,
              )
            : null,
          chain = (baseline ? baseline.configuration.chain : block.content.chain)?.trim()
        if (!chain) return { project: null }
        const previous = await catalogue.findPrecedingChainBlock(
          lesson.courseId,
          lesson.id,
          chain,
          kind,
          kind === 'studio' ? owner : undefined,
        )
        if (!previous || !qualified(previous.lessonId)) return { project: null }
        const saved =
          (await submission(previous.blockId)) ??
          (kind === 'studio'
            ? await readStudioCheckpoint(tx, catalogue, owner, previous, chain)
            : null)
        return {
          project: lessonCarryoverProject({
            kind,
            project: saved?.project ?? null,
            hasSubmission: saved !== null,
            owner: { userId: owner.userId, blockId: previous.blockId },
            initialProject:
              block.content.kind === 'studio'
                ? (baseline?.configuration.initialProject ?? block.content.initialProject)
                : null,
          }),
        }
      },
    )
  }

  artSlots(context: LearningStorageContext, query: LearningLessonAssetsQuery) {
    return this.read(context, query, async ({ catalogue, owner, lesson, block, submission }) => {
      if (block?.content.kind !== 'studio') throw new StudioBlockNotFoundError()
      const declared = block.content.artSlots,
        slots = declared && studioArtSlotsIssue(declared) === null ? declared : [],
        fillers = await catalogue.findArtSlotFillers(
          lesson.courseId,
          slots.map((slot) => slot.name),
        )
      return {
        slots: await Promise.all(
          slots.map(async (slot) => {
            const filler = fillers.get(slot.name),
              saved = filler ? await submission(filler.blockId) : null
            if (filler)
              assertLessonDrawingOwner(saved?.project, {
                userId: owner.userId,
                blockId: filler.blockId,
              })
            return {
              name: slot.name,
              mode: slot.mode,
              replaces: filler?.replaces ?? null,
              assetKind: filler?.assetKind ?? null,
              asset: saved?.project ?? null,
            }
          }),
        ),
      }
    })
  }

  showcase(context: LearningStorageContext, query: LearningLessonAssetsQuery) {
    return this.read(context, query, async ({ lesson, block, course, submission }) => {
      const base = {
          title: '',
          summary: '',
          defaultCoverUrl: null,
          chain: null,
          courseId: course.id,
          audience: course.audience,
        },
        showcase = block?.content.kind === 'studio' ? block.content.showcase : undefined
      if (
        hasComingSoonBlock(lesson.blocks) ||
        block?.content.kind !== 'studio' ||
        !showcase?.enabled ||
        !(await submission(block.id))
      )
        return { ...base, eligible: false }
      const title = showcase.title?.trim() || lesson.title
      return {
        eligible: true,
        title,
        summary: showcase.summary?.trim() || `Concluí o projeto "${title}"! 🎉`,
        defaultCoverUrl: showcase.defaultCoverUrl ?? null,
        chain: block.content.chain?.trim() || null,
        courseId: course.id,
        audience: course.audience,
      }
    })
  }
}

// Na Cena Viva a criança confere cada etapa e só envia o jogo no fim do curso.
// Reutiliza a evidência da própria conferência, sem criar entrega, XP ou nova cópia.
async function readStudioCheckpoint(
  tx: Parameters<Parameters<Database['transaction']>[0]>[0],
  catalogue: DrizzleCourseRepository,
  owner: LearningFactCoordinates,
  { lessonId, blockId }: { lessonId: string; blockId: string },
  chain: string,
) {
  const structure = await readLessonStructure(tx, lessonId)
  const section = structure && studioCheckpointSection(structure.sections, blockId)
  if (!section) return null
  const source = await catalogue.findLessonWithContent(lessonId, { includeAttachments: false })
  const content = source?.blocks.find((b) => b.id === blockId)?.content
  if (
    !source?.isPublished ||
    content?.kind !== 'studio' ||
    !isCenaVivaExperiment(content) ||
    content.chain?.trim() !== chain
  )
    return null
  const [row] = await tx
    .select({ project: sql<unknown>`${lessonEvidence.payload}->'project'` })
    .from(lessonEvidence)
    .where(
      and(
        eq(lessonEvidence.subjectKind, owner.subjectKind),
        eq(lessonEvidence.userId, owner.userId),
        creatorAccountMatches(lessonEvidence.accountId, owner.accountId),
        eq(lessonEvidence.lessonId, lessonId),
        eq(lessonEvidence.blockId, blockId),
        eq(lessonEvidence.sectionId, section.id),
        eq(lessonEvidence.kind, 'section_project'),
        eq(lessonEvidence.revision, sectionProgressRevision(section, source)),
        sql`${lessonEvidence.payload}->'passed' = 'true'::jsonb`,
      ),
    )
    .orderBy(desc(lessonEvidence.createdAt), desc(lessonEvidence.id))
    .limit(1)
  return row ?? null
}
