import { randomUUID } from 'node:crypto'
import { creationStorageKey, isContentFingerprint } from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { DomainError, ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  GalleryCopyGenerationSchema,
  type PintaLessonDelivery,
  type PintaLessonDeliveryInput,
  PintaLessonDeliveryInputSchema,
  pintaLessonDeliveryForOwner,
  pintaLessonDeliveryKey,
} from '@sistemazero/core/learning'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
  type SchoolLearningDeliveryActor,
  SchoolLearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../domain/course/lesson-block'
import { gallerySubmissionReceipt } from '../../domain/learning/gallery-receipt'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { LearningGalleryCopyRepository } from '../../domain/ports/learning-gallery-copy-repository.port'
import type { LearningSubmissionRepository } from '../../domain/ports/learning-submission-repository.port'
import { stableJson } from '../../domain/shared/stable-json'
import type { LearnerSectionProgressionService } from '../learning/learner-section-progression.service'
import type { LearningExecutionService } from '../learning/learning-execution.service'
import type { SchoolLearningExecutionRequest } from '../learning/learning-execution-request'
import type { PintaLessonSourceService } from '../learning/pinta-lesson-source.service'
import type { SchoolLearningAdmissionService } from './school-learning-admission.service'
import type { SchoolLessonCreationsService } from './school-lesson-creations.service'

/** The lesson block that a badge session delivers. The browser never chooses the subject. */
export const SchoolLessonDeliveryTargetSchema = z
  .strictObject({
    actor: SchoolLearningDeliveryActorSchema,
    lessonId: z.uuid(),
    blockId: z.uuid(),
  })
  .readonly()
export type SchoolLessonDeliveryTarget = z.infer<typeof SchoolLessonDeliveryTargetSchema>

type Receipt = { submittedAt: string; passed?: boolean; score?: number }
export type SchoolPintaDeliveryPlan =
  | { completed: true; result: Receipt }
  | {
      completed: false
      copyGeneration: string
      snapshot: PintaLessonDelivery
      copies: { source: string; destination: string }[]
      /** The private source the BFF uses to derive the only address it may copy from. */
      source: { identity: LearningStorageIdentity; generationCreatedAt: string }
    }

class AlreadyDelivered extends DomainError {
  readonly code = 'SCHOOL_PINTA_ALREADY_DELIVERED'
  constructor(readonly result: Receipt) {
    super('This lesson request is already delivered.')
  }
}

const NOT_SAVED =
  'Guarde o desenho completo antes de enviar. Se ele mudou, confira a versão e tente de novo.'

/**
 * C2b (Sistema Zero Escola): the badge delivers the drawing made in the lesson's Pinta block.
 *
 * - The source is ONLY the canonical lesson object confirmed in C1 for this profile and block
 *   (`SchoolLessonCreationsService.download`: the current confirmed revision and the private
 *   source). Never a free-tool receipt, a parent actor or another operation's permission.
 * - The copy protocol is the account's (one immutable copy per generation, with retention), and
 *   the submission goes through the canonical writer (`LearningExecutionService.submit`, the same
 *   lesson, seat, sequence and final-part rules, with the explicit admission before the write).
 * - Nothing is published: no mural, gallery, Hub post, remix or public link (C4 opens the school
 *   wall with the teacher's approval).
 *
 * Each step resolves a fresh badge source in Auth; nothing is cached between operations.
 */
export class SchoolLessonDeliveryService {
  constructor(
    private readonly deps: {
      execution: Pick<LearningExecutionService, 'authorizeLesson' | 'submit'>
      admission: Pick<SchoolLearningAdmissionService, 'prepare'>
      drafts: Pick<SchoolLessonCreationsService, 'download'>
      sections: Pick<LearnerSectionProgressionService, 'assertBlock' | 'assertSubmissionBlock'>
      submissions: Pick<LearningSubmissionRepository, 'find'>
      copies: Pick<LearningGalleryCopyRepository, 'reserve' | 'assertActive'>
      source: Pick<PintaLessonSourceService, 'load'>
      /** Private request for the forwarded claims; each effect resolves Auth again. */
      schoolRequest: (actor: SchoolLearningDeliveryActor) => SchoolLearningExecutionRequest
      id?: () => string
    },
  ) {}

  async preparePinta(
    targetInput: SchoolLessonDeliveryTarget,
    commandInput: PintaLessonDeliveryInput,
    options: { signal?: AbortSignal; copyGeneration?: string } = {},
  ): Promise<SchoolPintaDeliveryPlan> {
    const target = SchoolLessonDeliveryTargetSchema.parse(targetInput),
      parsed = PintaLessonDeliveryInputSchema.safeParse(commandInput)
    if (!parsed.success) throw new ValidationError('O pedido de entrega do desenho é inválido.')
    const command = parsed.data,
      lessonId = target.lessonId.toLowerCase(),
      blockId = target.blockId.toLowerCase(),
      profileId = target.actor.school.profileId,
      signal = AbortSignal.any([
        AbortSignal.timeout(50_000),
        ...(options.signal ? [options.signal] : []),
      ]),
      owned = <T>(work: () => Promise<T>) => awaitWithSignal(work, signal),
      request = this.deps.schoolRequest(target.actor)
    // Write-free authorization first: lesson, seat, sequence lock and block.
    const scope = await owned(() =>
      this.deps.execution.authorizeLesson(request, lessonId, 'execute'),
    )
    if (scope.privileged || scope.context.kind !== 'learner_profile')
      throw new LearningIdentityUnavailableError()
    const block = scope.lesson.blocks.find((item) => item.id === blockId)
    if (hasComingSoonBlock(scope.lesson.blocks) || !block) throw new LessonNotFoundError()
    if (
      block.content.kind !== 'pinta' ||
      block.content.gallery ||
      block.content.purpose === 'experiment'
    )
      throw new ValidationError('Esta atividade não recebe um desenho feito na aula.')
    const inspection = await owned(() =>
      this.deps.sections.assertBlock(scope.context, scope.lesson, blockId),
    )
    this.deps.sections.assertSubmissionBlock(inspection, blockId)
    if (block.contentRevision !== command.revision) throw new LearningConflictError()
    // A retry of an accepted request answers with the stored receipt.
    const previous = await owned(() =>
        this.deps.submissions.find(scope.context, lessonId, blockId),
      ),
      saved =
        previous && pintaLessonDeliveryForOwner(previous.project, { userId: profileId, blockId })
    if (saved && previous && saved.requestId === command.requestId) {
      if (
        saved.source.revision !== command.sourceRevision ||
        saved.blockRevision !== command.revision
      )
        throw new LearningConflictError()
      scope.assertCurrent()
      return { completed: true, result: gallerySubmissionReceipt(previous) }
    }
    // The source: the confirmed canonical object of this profile and block (C1), re-derived.
    const draft = await owned(() =>
      this.deps.drafts.download({ actor: target.actor, tool: 'lesson-pinta', blockId, lessonId }),
    )
    const identity = LearningStorageIdentitySchema.parse(draft.source.identity),
      item = draft.item
    if (identity.kind !== 'learner_profile' || identity.profileId !== profileId)
      throw new LearningIdentityUnavailableError()
    const expectedSource =
      item &&
      canonicalLessonCreationObjectKey(
        identity,
        draft.source.generationCreatedAt,
        creationStorageKey(profileId, 'lesson-pinta', blockId, item.revision, 'kids'),
      )
    if (
      item?.tool !== 'lesson-pinta' ||
      item.itemId !== blockId ||
      item.revision !== command.sourceRevision ||
      item.formatVersion !== 8 ||
      // Revisão do C2b: sem a impressão do objeto confirmado não há o que conferir depois da
      // cópia (o SQL recusa). Recusa aqui, antes da admissão e de qualquer cópia.
      !isContentFingerprint(item.contentFingerprint) ||
      draft.parts.length !== 0 ||
      !draft.storageRef ||
      draft.storageRef !== expectedSource
    )
      throw new ValidationError(NOT_SAVED)
    // Explicit admission precedes the first write (the copy reservation).
    const admission = await owned(() => this.deps.admission.prepare(request))
    if (admission.profileId !== profileId) throw new LearningIdentityUnavailableError()
    scope.assertCurrent()
    const generation = options.copyGeneration ?? (this.deps.id ?? randomUUID)()
    if (!GalleryCopyGenerationSchema.safeParse(generation).success)
      throw new ValidationError('A tentativa de cópia do desenho é inválida.')
    const snapshot: PintaLessonDelivery = {
      kind: 'pinta-lesson-delivery',
      version: 1,
      requestId: command.requestId,
      copyGeneration: generation,
      blockRevision: command.revision,
      source: {
        itemId: blockId,
        revision: item.revision,
        formatVersion: 8,
        storageKey: pintaLessonDeliveryKey(profileId, blockId, command.requestId, generation),
      },
    }
    const copy = { lessonId, blockId, revision: command.revision, generation, snapshot }
    await owned(() =>
      options.copyGeneration
        ? this.deps.copies.assertActive(scope.context, copy, inspection.facts.publication)
        : this.deps.copies
            .reserve(scope.context, copy, inspection.facts.publication)
            .then(() => undefined),
    )
    scope.assertCurrent()
    return {
      completed: false,
      copyGeneration: generation,
      snapshot,
      copies: [{ source: draft.storageRef, destination: snapshot.source.storageKey }],
      source: { identity, generationCreatedAt: draft.source.generationCreatedAt },
    }
  }

  /** Private transport only: the BFF has copied this exact generation from the derived source. */
  async commitPinta(
    targetInput: SchoolLessonDeliveryTarget,
    commandInput: PintaLessonDeliveryInput,
    location: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ): Promise<Receipt> {
    const target = SchoolLessonDeliveryTargetSchema.parse(targetInput),
      command = PintaLessonDeliveryInputSchema.parse(commandInput),
      copiedLocation = structuredClone(location),
      generation = GalleryCopyGenerationSchema.parse(options.copyGeneration),
      lessonId = target.lessonId.toLowerCase(),
      blockId = target.blockId.toLowerCase(),
      profileId = target.actor.school.profileId,
      signal = AbortSignal.any([
        AbortSignal.timeout(50_000),
        ...(options.signal ? [options.signal] : []),
      ]),
      owned = <T>(work: () => Promise<T>) => awaitWithSignal(work, signal)
    const plan = await this.preparePinta(target, command, { signal, copyGeneration: generation })
    if (plan.completed) return plan.result
    // The copied bytes must be the complete lesson drawing of the confirmed revision.
    const inspected = await owned(() =>
      this.deps.source.load(copiedLocation, plan.snapshot, { userId: profileId, blockId }, signal),
    )
    const confirmed = await owned(() =>
      this.deps.drafts.download({ actor: target.actor, tool: 'lesson-pinta', blockId, lessonId }),
    )
    if (
      confirmed.item?.revision !== plan.snapshot.source.revision ||
      !isContentFingerprint(confirmed.item.contentFingerprint) ||
      confirmed.item.contentFingerprint !== inspected.fingerprint
    )
      throw new LearningConflictError()
    const authorize = async (checkSignal: AbortSignal) => {
      const current = await awaitWithSignal(
        () =>
          this.preparePinta(target, command, { signal: checkSignal, copyGeneration: generation }),
        checkSignal,
      )
      if (current.completed) throw new AlreadyDelivered(current.result)
      if (stableJson(current.snapshot) !== stableJson(plan.snapshot))
        throw new LearningConflictError()
    }
    try {
      await authorize(signal)
      return await owned(() =>
        this.deps.execution.submit(
          this.deps.schoolRequest(target.actor),
          {
            operationId: command.requestId,
            lessonId,
            blockId,
            revision: command.revision,
            kind: 'pinta',
            project: plan.snapshot,
            ...(command.message !== undefined ? { message: command.message } : {}),
            ...(command.messageSpoken !== undefined
              ? { messageSpoken: command.messageSpoken }
              : {}),
          },
          {
            signal,
            pintaDocument: {
              snapshot: plan.snapshot,
              fingerprint: inspected.fingerprint,
              authorize,
            },
          },
        ),
      )
    } catch (error) {
      signal.throwIfAborted()
      if (error instanceof AlreadyDelivered) return error.result
      throw error
    }
  }
}
