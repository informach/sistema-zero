import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import {
  type LearningLessonPublication,
  LearningLessonPublicationSchema,
} from '../../../domain/learning/lesson-publication'
import { LiveConflictError } from '../../../domain/live/live.errors'
import type {
  LearningStudioBindingRepository,
  LearningStudioBlock,
  LearningStudioConfirmation,
} from '../../../domain/ports/learning-studio-binding-repository.port'
import type { StudioLessonBinding } from '../../../domain/ports/studio-lesson-binding-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import { studioLessonBaseline } from '../../../domain/studio/lesson-baseline'
import type { Database } from './db'
import {
  assertLearningLessonPublication,
  withLearningLessonRead,
  withLearningLessonWrite,
} from './learning-lesson-context'
import type { LearningFactCoordinates } from './learning-subject-coordinates'
import { activeLessonBlocks, studioLessonBindings } from './schema'
import {
  insertStudioLessonBinding,
  readStudioLessonBinding,
  type StudioBindingTransaction,
} from './studio-lesson-binding.repository'

const blockSchema = z.strictObject({ lessonId: IdentityUuidSchema, blockId: IdentityUuidSchema })
const confirmationSchema = z.strictObject({
  baselineId: z.string().regex(/^[0-9a-f]{64}$/),
  environment: z.unknown(),
})

export function assertStoredLearningStudioBinding(
  binding: StudioLessonBinding,
  block: LearningStudioBlock,
  courseId: string,
) {
  if (binding.workspaceId)
    throw new LiveConflictError('O vínculo deste projeto mudou. Reabra a aula para continuar.')
  return assertLearningStudioBaseline(binding.baseline, block, courseId)
}

/** Integridade da configuração, compartilhada por vínculos gravados e de encontro explicitamente qualificados. */
export function assertLearningStudioBaseline(
  baseline: StudioLessonBinding['baseline'],
  block: LearningStudioBlock,
  courseId: string,
) {
  if (
    baseline.blockId !== block.blockId ||
    baseline.lessonId !== block.lessonId ||
    baseline.courseId !== courseId
  )
    throw new LiveConflictError('O vínculo deste projeto mudou. Reabra a aula para continuar.')
  const canonical = studioLessonBaseline(baseline)
  if (
    canonical.id !== baseline.id ||
    stableJson(canonical.configuration) !== stableJson(baseline.configuration)
  )
    throw new LiveConflictError('A configuração preservada deste projeto precisa ser conferida.')
  return baseline
}

function assertConfirmation(
  confirmation: LearningStudioConfirmation,
  baseline: StudioLessonBinding['baseline'],
) {
  if (
    confirmation.baselineId !== baseline.id ||
    studioProjectContinuityIssue(confirmation.environment, baseline.configuration.initialProject)
  )
    throw new LiveConflictError(
      'A configuração desta aula mudou. Seu trabalho foi preservado; reabra a aula.',
    )
}

/** Identity/provenance qualified storage; licensing and section gates belong to the application. */
export class DrizzleLearningStudioBindingRepository implements LearningStudioBindingRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  private async resolve(
    tx: StudioBindingTransaction,
    owner: LearningFactCoordinates,
    block: LearningStudioBlock,
    publication: LearningLessonPublication,
    confirmation?: LearningStudioConfirmation,
  ) {
    if (publication.modality !== 'recorded')
      throw new LiveConflictError('Abra este projeto pela sala da oficina.')
    const [published] = await tx
      .select({ content: activeLessonBlocks.content, kind: activeLessonBlocks.kind })
      .from(activeLessonBlocks)
      .where(
        and(
          eq(activeLessonBlocks.id, block.blockId),
          eq(activeLessonBlocks.lessonId, block.lessonId),
        ),
      )
    if (published?.kind !== 'studio' || published.content.kind !== 'studio')
      throw new LessonNotFoundError()
    // Do not let the legacy reader's account filter hide a conflicting historical origin.
    const [provenance] = await tx
      .select({ accountId: studioLessonBindings.accountId })
      .from(studioLessonBindings)
      .where(
        and(
          eq(studioLessonBindings.subjectKind, owner.subjectKind),
          eq(studioLessonBindings.userId, owner.userId),
          eq(studioLessonBindings.blockId, block.blockId),
        ),
      )
    if (provenance && provenance.accountId !== owner.accountId)
      throw new LiveConflictError('A origem do projeto preservado precisa ser conferida.')
    const stored = await readStudioLessonBinding(tx, owner, block.blockId)
    if (stored) {
      const baseline = assertStoredLearningStudioBinding(stored, block, publication.courseId)
      if (confirmation) assertConfirmation(confirmation, baseline)
      return { ...baseline, bound: true }
    }
    const baseline = studioLessonBaseline({
      ...block,
      courseId: publication.courseId,
      configuration: published.content,
    })
    if (!confirmation) return { ...baseline, bound: false }
    assertConfirmation(confirmation, baseline)
    const admitted = await insertStudioLessonBinding(tx, owner, baseline, null)
    const result = assertStoredLearningStudioBinding(admitted, block, publication.courseId)
    if (result.id !== baseline.id)
      throw new LiveConflictError('O projeto foi aberto em outro aparelho. Reabra a aula.')
    return { ...result, bound: true }
  }

  prepare(
    context: LearningStorageContext,
    blockInput: LearningStudioBlock,
    publication: LearningLessonPublication,
  ) {
    const block = blockSchema.parse(blockInput),
      expected = LearningLessonPublicationSchema.parse(publication)
    return withLearningLessonRead(
      this.db,
      context,
      block.lessonId,
      this.clock,
      async (tx, owner, { course }) => {
        await assertLearningLessonPublication(tx, block.lessonId, course, expected)
        return this.resolve(tx, owner, block, expected)
      },
    )
  }

  confirm(
    context: LearningStorageContext,
    blockInput: LearningStudioBlock,
    confirmationInput: LearningStudioConfirmation,
    publication: LearningLessonPublication,
  ) {
    const block = blockSchema.parse(blockInput),
      confirmation = confirmationSchema.parse(structuredClone(confirmationInput)),
      expected = LearningLessonPublicationSchema.parse(publication)
    return withLearningLessonWrite(
      this.db,
      context,
      block.lessonId,
      this.clock,
      async (tx, owner, _at, course) => {
        await assertLearningLessonPublication(tx, block.lessonId, course, expected)
        return this.resolve(tx, owner, block, expected, confirmation)
      },
    )
  }
}
