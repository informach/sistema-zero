import { randomUUID } from 'node:crypto'
import { DomainError, ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  GalleryCopyGenerationSchema,
  type PintaLessonDeliveryInput,
  PintaLessonDeliveryInputSchema,
  type PintaLessonDeliveryPlan,
  pintaLessonDeliveryForOwner,
  pintaLessonDeliveryKey,
} from '@sistemazero/core/learning'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../domain/course/lesson-block'
import { pintaLessonSourceKey } from '../../domain/creations/pinta-lesson-seal'
import { gallerySubmissionReceipt } from '../../domain/learning/gallery-receipt'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import { lessonFactAudience } from '../../domain/learning/legacy-lesson-fact-kind'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { CreationsRepository } from '../../domain/ports/creations-repository.port'
import type { GalleryCopyRepository } from '../../domain/ports/gallery-copy-repository.port'
import type { ProgressRepository } from '../../domain/ports/progress-repository.port'
import type { StudioSubmissionRepository } from '../../domain/ports/studio-submission-repository.port'
import { stableJson } from '../../domain/shared/stable-json'
import { assertLessonUnlocked } from '../lesson-locking/lesson-locking'
import type { SubmitStudioProjectService } from '../submit-studio-project/submit-studio-project.service'
import type { LearningActor } from './learning.service'
import type { LessonDeliveryCourseAccess } from './lesson-delivery-protocol'
import type { PintaLessonSourceService } from './pinta-lesson-source.service'
import type { SectionProgressionService } from './section-progression.service'

type Receipt = Extract<PintaLessonDeliveryPlan, { completed: true }>['result']
class PintaAlreadyCommitted extends DomainError {
  readonly code = 'PINTA_LESSON_ALREADY_COMMITTED'
  constructor(readonly result: Receipt) {
    super('This lesson request is already committed.')
  }
}

/** The existing generation/retention protocol, for a drawing made inside its lesson. */

export class PintaLessonDeliveryService {
  constructor(
    private readonly courses: CourseRepository,
    private readonly access: LessonDeliveryCourseAccess,
    private readonly progress: Pick<ProgressRepository, 'listCompletedLessonIds'>,
    private readonly sections: Pick<SectionProgressionService, 'assertBlock'>,
    private readonly creations: Pick<CreationsRepository, 'get'>,
    private readonly submissions: Pick<StudioSubmissionRepository, 'getOne'>,
    private readonly submit: Pick<SubmitStudioProjectService, 'execute'>,
    private readonly copies: Pick<GalleryCopyRepository, 'reserve' | 'assertActive'>,
    private readonly source: Pick<PintaLessonSourceService, 'load'>,
  ) {}

  async prepare(
    actor: LearningActor,
    lessonId: string,
    blockId: string,
    input: PintaLessonDeliveryInput,
    options: { signal?: AbortSignal; copyGeneration?: string } = {},
  ): Promise<PintaLessonDeliveryPlan> {
    const owner = { ...actor }
    const parsed = PintaLessonDeliveryInputSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('O pedido de entrega do desenho é inválido.')
    const delivery = parsed.data
    const signal = AbortSignal.any([
      AbortSignal.timeout(50_000),
      ...(options.signal ? [options.signal] : []),
    ])
    const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
    const lesson = await owned(() => this.courses.findLessonWithContent(lessonId))
    if (!lesson?.isPublished || hasComingSoonBlock(lesson.blocks)) throw new LessonNotFoundError()
    const { course } = await owned(() =>
      this.access.requireById(owner.accountId, lesson.courseId, owner.privileged, owner.userId, {
        lessonId,
      }),
    )
    const ownerAudience = lessonFactAudience(owner.subjectKind)
    await owned(() =>
      assertLessonUnlocked(
        this.courses,
        this.progress,
        course,
        lessonId,
        owner.userId,
        owner.privileged,
      ),
    )
    await owned(() =>
      this.sections.assertBlock(owner, lesson, blockId, owner.privileged, true, { signal }),
    )
    const block = lesson.blocks.find((item) => item.id === blockId)
    if (
      block?.content.kind !== 'pinta' ||
      block.content.gallery ||
      block.content.purpose === 'experiment'
    )
      throw new ValidationError('Esta atividade não recebe um desenho feito na aula.')
    if (block.contentRevision !== delivery.revision) throw new LearningConflictError()
    const previous = await owned(() => this.submissions.getOne(owner.userId, blockId))
    const saved =
      previous && pintaLessonDeliveryForOwner(previous.project, { userId: owner.userId, blockId })
    if (saved?.requestId === delivery.requestId) {
      if (
        saved.source.revision !== delivery.sourceRevision ||
        saved.blockRevision !== delivery.revision
      )
        throw new LearningConflictError()
      return { completed: true, result: gallerySubmissionReceipt(previous!) }
    }
    const creation = await owned(() =>
      this.creations.get(owner.userId, 'lesson-pinta', blockId, ownerAudience),
    )
    if (
      !creation ||
      creation.userId !== owner.userId ||
      creation.accountId !== owner.accountId ||
      creation.tool !== 'lesson-pinta' ||
      creation.itemId !== blockId ||
      creation.audience !== ownerAudience ||
      creation.deletedAt ||
      !creation.storageRef ||
      creation.revision !== delivery.sourceRevision ||
      creation.formatVersion !== 8 ||
      creation.parts.length !== 0 ||
      creation.studioSealReceipt ||
      !pintaLessonSourceKey(
        creation.storageRef,
        owner.userId,
        blockId,
        creation.revision,
        ownerAudience,
      )
    )
      throw new ValidationError(
        'Guarde o desenho completo na sua conta antes de enviar. Se ele mudou, confira a versão e tente novamente.',
      )
    const generation = options.copyGeneration ?? randomUUID()
    if (!GalleryCopyGenerationSchema.safeParse(generation).success)
      throw new ValidationError('A tentativa de cópia do desenho é inválida.')
    const snapshot = {
      kind: 'pinta-lesson-delivery' as const,
      version: 1 as const,
      requestId: delivery.requestId,
      copyGeneration: generation,
      blockRevision: delivery.revision,
      source: {
        itemId: blockId,
        revision: creation.revision,
        formatVersion: 8 as const,
        storageKey: pintaLessonDeliveryKey(owner.userId, blockId, delivery.requestId, generation),
      },
    }
    const attempt = { ...owner, generation, blockId, snapshot }
    await owned(() =>
      options.copyGeneration
        ? this.copies.assertActive(attempt, new Date())
        : this.copies.reserve(attempt, new Date()),
    )
    return {
      completed: false,
      copyGeneration: generation,
      snapshot,
      copies: [{ source: creation.storageRef, destination: snapshot.source.storageKey }],
    }
  }

  /** Internal HMAC route only: the BFF has finished copying this exact generation. */
  async commit(
    actor: LearningActor,
    lessonId: string,
    blockId: string,
    input: PintaLessonDeliveryInput,
    location: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ): Promise<Receipt> {
    const owner = { ...actor },
      delivery = structuredClone(input),
      copiedLocation = structuredClone(location)
    const signal = AbortSignal.any([
      AbortSignal.timeout(50_000),
      ...(options.signal ? [options.signal] : []),
    ])
    const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
    const generation = options.copyGeneration
    if (!GalleryCopyGenerationSchema.safeParse(generation).success)
      throw new ValidationError('A tentativa de cópia do desenho é inválida.')
    const plan = await owned(() =>
      this.prepare(owner, lessonId, blockId, delivery, { signal, copyGeneration: generation }),
    )
    if (plan.completed) return plan.result
    const inspected = await owned(() =>
      this.source.load(copiedLocation, plan.snapshot, { userId: owner.userId, blockId }, signal),
    )
    const authorize = async (checkSignal: AbortSignal) => {
      const current = await awaitWithSignal(
        () =>
          this.prepare(owner, lessonId, blockId, delivery, {
            signal: checkSignal,
            copyGeneration: generation,
          }),
        checkSignal,
      )
      if (current.completed) throw new PintaAlreadyCommitted(current.result)
      if (stableJson(current.snapshot) !== stableJson(plan.snapshot))
        throw new LearningConflictError()
    }
    try {
      await authorize(signal)
      const result = await owned(() =>
        this.submit.execute(owner.userId, lessonId, blockId, plan.snapshot, {
          signal,
          accountId: owner.accountId,
          privileged: owner.privileged,
          kind: 'pinta',
          message: delivery.message,
          messageSpoken: delivery.messageSpoken,
          pintaDocument: { snapshot: plan.snapshot, fingerprint: inspected.fingerprint, authorize },
        }),
      )
      const persisted = await owned(() => this.submissions.getOne(owner.userId, blockId))
      const winner =
        persisted &&
        pintaLessonDeliveryForOwner(persisted.project, { userId: owner.userId, blockId })
      return winner?.requestId === delivery.requestId
        ? gallerySubmissionReceipt(persisted!)
        : result
    } catch (error) {
      signal.throwIfAborted()
      if (error instanceof PintaAlreadyCommitted) return error.result
      throw error
    }
  }
}
