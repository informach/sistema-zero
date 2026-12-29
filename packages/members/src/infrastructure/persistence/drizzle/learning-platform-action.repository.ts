import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import {
  type LearningLessonPublication,
  LearningLessonPublicationSchema,
} from '../../../domain/learning/lesson-publication'
import {
  PlatformActionEvidenceSchema,
  PlatformActionOutcomeSchema,
  PlatformActionRequestSchema,
} from '../../../domain/learning/platform-action-evidence'
import { sectionProgressRevision } from '../../../domain/learning/section-progress-calculation'
import type {
  LearningPlatformActionReceipt,
  LearningPlatformActionRepository,
  LearningPlatformActionRequest,
  SaveLearningPlatformAction,
} from '../../../domain/ports/learning-platform-action-repository.port'
import type { Database } from './db'
import {
  assertLearningLessonPublication,
  withLearningLessonRead,
  withLearningLessonWrite,
} from './learning-lesson-context'
import type { learningSubjectCoordinates } from './learning-subject-coordinates'
import { readLessonStructure } from './lesson-structure'
import { lessonEvidence } from './schema'
import { readSectionProgress, writeSectionProgress } from './section-progress-store'
import { sqlFailureMatches } from './transient-sql-failure'

type Store = Pick<Database, 'select'>

async function readReceipt(
  store: Store,
  owner: ReturnType<typeof learningSubjectCoordinates>,
  request: LearningPlatformActionRequest,
): Promise<LearningPlatformActionReceipt | null> {
  const [row] = await store.select().from(lessonEvidence).where(eq(lessonEvidence.id, request.id))
  if (!row) return null
  if (
    row.kind !== 'platform_action' ||
    row.userId !== owner.userId ||
    row.accountId !== owner.accountId ||
    row.lessonId !== request.lessonId ||
    row.sectionId !== request.sectionId ||
    row.blockId !== null
  )
    throw new LearningConflictError()
  const payload = PlatformActionEvidenceSchema.safeParse(row.payload)
  if (!payload.success || payload.data.structureRevision !== request.structureRevision)
    throw new LearningConflictError()
  return {
    state: 'replayed',
    result: PlatformActionOutcomeSchema.parse(payload.data),
    createdAt: row.createdAt.toISOString(),
  }
}

export class DrizzleLearningPlatformActionRepository implements LearningPlatformActionRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async find(context: LearningStorageContext, input: LearningPlatformActionRequest) {
    const request = PlatformActionRequestSchema.parse(input)
    return withLearningLessonRead(this.db, context, request.lessonId, this.clock, (tx, owner) =>
      readReceipt(tx, owner, request),
    )
  }

  async save(
    context: LearningStorageContext,
    input: SaveLearningPlatformAction,
    publication: LearningLessonPublication,
  ): Promise<LearningPlatformActionReceipt> {
    const command = structuredClone(input),
      request = PlatformActionRequestSchema.parse({
        id: command.id,
        lessonId: command.lessonId,
        sectionId: command.sectionId,
        structureRevision: command.structureRevision,
      }),
      result = PlatformActionOutcomeSchema.parse(command.result),
      expected = LearningLessonPublicationSchema.parse(publication)
    try {
      return await withLearningLessonWrite(
        this.db,
        context,
        request.lessonId,
        this.clock,
        async (tx, owner, at, course) => {
          const replay = await readReceipt(tx, owner, request)
          if (replay) return replay
          await assertLearningLessonPublication(tx, request.lessonId, course, expected)
          const structure = await readLessonStructure(tx, request.lessonId),
            section = structure?.sections.find((item) => item.id === request.sectionId)
          if (
            !structure ||
            structure.revision !== request.structureRevision ||
            !section ||
            section.completion?.platformAction !== result.action ||
            sectionProgressRevision(section, {
              blocks: command.blockRevisions.map((block) => ({
                id: block.id,
                contentRevision: block.revision,
              })),
            }) !== command.sectionRevision
          )
            throw new LearningConflictError()
          const previous = (await readSectionProgress(tx, owner, request.lessonId)).find(
            (record) => record.sectionId === request.sectionId,
          )
          const createdAt = at.toISOString()
          await writeSectionProgress(tx, owner, {
            lessonId: request.lessonId,
            structureRevision: request.structureRevision,
            records: [
              {
                sectionId: request.sectionId,
                revision: command.sectionRevision,
                completedAt: previous?.completedAt ?? (result.passed ? createdAt : null),
                projectPassed: false,
              },
            ],
            blockRevisions: command.blockRevisions,
            evidence: {
              id: request.id,
              kind: 'platform_action',
              blockId: null,
              sectionId: request.sectionId,
              revision: command.sectionRevision,
              createdAt,
              payload: {
                ...result,
                sectionTitle: section.title,
                structureRevision: request.structureRevision,
              },
            },
          })
          return { state: 'recorded', result, createdAt }
        },
      )
    } catch (cause) {
      if (sqlFailureMatches(cause, ['23505'])) throw new LearningConflictError()
      throw cause
    }
  }
}
