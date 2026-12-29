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
  type SchoolLessonGalleryDeliveryInput,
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
import type {
  NativeLearningExecutionRequest,
  SchoolLearningExecutionRequest,
} from '../learning/learning-execution-request'
import type { AuthorizedLearningLesson } from '../learning/learning-lesson-authorization'
import type { PintaLessonSourceService } from '../learning/pinta-lesson-source.service'
import type { SchoolLearningAdmissionService } from './school-learning-admission.service'
import type { SchoolLessonCreationsService } from './school-lesson-creations.service'
import {
  type CanonicalGalleryDeliveryPrincipal,
  CanonicalGalleryLessonDelivery,
  type SchoolGalleryDeliveryPlan,
} from './school-lesson-gallery-delivery.service'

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

/** The confirmed canonical lesson object of the block and its private source (C1/C3b drafts). */
type CanonicalLessonDraftDownload = Awaited<ReturnType<SchoolLessonCreationsService['download']>>

/**
 * Revisão do C3b: who delivers the drawing of the lesson's Pinta block from the confirmed canonical
 * lesson object. The badge (C2b) and the profile session at home of a profile taken from the school
 * share the same protocol; each one says how to resolve its request, read its canonical object and
 * pass the admission before the first write.
 */
export interface CanonicalPintaDeliveryPrincipal<
  Request extends NativeLearningExecutionRequest = NativeLearningExecutionRequest,
> {
  readonly profileId: string
  /** The canonical writer's request, with the current Auth source (fresh on every call). */
  request(): Request | Promise<Request>
  /** The lesson's scope must be this session's (the home session: the school origin only). */
  assertScope?(scope: AuthorizedLearningLesson): void
  /** The confirmed canonical object of this profile and block, with the private source. */
  download(lessonId: string, blockId: string): Promise<CanonicalLessonDraftDownload>
  /**
   * Before the first write (the copy reservation). The badge admits explicitly; the home session
   * never admits and only checks the admission that already exists.
   */
  admit(request: Request, scope: AuthorizedLearningLesson): Promise<void>
}

export interface CanonicalPintaDeliveryDeps {
  execution: Pick<LearningExecutionService, 'authorizeLesson' | 'submit'>
  sections: Pick<LearnerSectionProgressionService, 'assertBlock' | 'assertSubmissionBlock'>
  submissions: Pick<LearningSubmissionRepository, 'find'>
  copies: Pick<LearningGalleryCopyRepository, 'reserve' | 'assertActive'>
  source: Pick<PintaLessonSourceService, 'load'>
  id?: () => string
}

/**
 * The delivery of the drawing made in the lesson's Pinta block, from the confirmed canonical lesson
 * object (C2b on the badge; revisão do C3b at home for the profile taken from the school).
 *
 * - The source is ONLY the canonical lesson object confirmed for this profile and block (the current
 *   confirmed revision and the private source, the key re-derived). Never a free-tool receipt, a
 *   parent actor or another operation's permission.
 * - Order: write-free authorization (lesson, seat or license, sequence lock and final part), the
 *   canonical object, the admission (the badge admits; home only checks), the copy reservation.
 * - The copy protocol is the account's (one immutable copy per generation, with retention), and
 *   the submission goes through the canonical writer (`LearningExecutionService.submit`).
 * - Nothing is published: no mural, gallery, Hub post, remix or public link.
 *
 * Each step resolves a fresh source in Auth; nothing is cached between operations.
 */
export class CanonicalPintaLessonDelivery {
  constructor(private readonly deps: CanonicalPintaDeliveryDeps) {}

  async preparePinta<Request extends NativeLearningExecutionRequest>(
    principal: CanonicalPintaDeliveryPrincipal<Request>,
    target: { lessonId: string; blockId: string },
    commandInput: PintaLessonDeliveryInput,
    options: { signal?: AbortSignal; copyGeneration?: string } = {},
  ): Promise<SchoolPintaDeliveryPlan> {
    const parsed = PintaLessonDeliveryInputSchema.safeParse(commandInput)
    if (!parsed.success) throw new ValidationError('O pedido de entrega do desenho é inválido.')
    const command = parsed.data,
      lessonId = target.lessonId.toLowerCase(),
      blockId = target.blockId.toLowerCase(),
      profileId = principal.profileId,
      signal = AbortSignal.any([
        AbortSignal.timeout(50_000),
        ...(options.signal ? [options.signal] : []),
      ]),
      owned = <T>(work: () => Promise<T>) => awaitWithSignal(work, signal),
      request = await owned(async () => principal.request())
    // Write-free authorization first: lesson, seat, sequence lock and block.
    const scope = await owned(() =>
      this.deps.execution.authorizeLesson(request, lessonId, 'execute'),
    )
    if (scope.privileged || scope.context.kind !== 'learner_profile')
      throw new LearningIdentityUnavailableError()
    principal.assertScope?.(scope)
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
    // The source: the confirmed canonical object of this profile and block, re-derived.
    const draft = await owned(() => principal.download(lessonId, blockId))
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
    // The admission precedes the first write (the copy reservation).
    await owned(() => principal.admit(request, scope))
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
  async commitPinta<Request extends NativeLearningExecutionRequest>(
    principal: CanonicalPintaDeliveryPrincipal<Request>,
    target: { lessonId: string; blockId: string },
    commandInput: PintaLessonDeliveryInput,
    location: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ): Promise<Receipt> {
    const command = PintaLessonDeliveryInputSchema.parse(commandInput),
      copiedLocation = structuredClone(location),
      generation = GalleryCopyGenerationSchema.parse(options.copyGeneration),
      lessonId = target.lessonId.toLowerCase(),
      blockId = target.blockId.toLowerCase(),
      profileId = principal.profileId,
      signal = AbortSignal.any([
        AbortSignal.timeout(50_000),
        ...(options.signal ? [options.signal] : []),
      ]),
      owned = <T>(work: () => Promise<T>) => awaitWithSignal(work, signal)
    const ids = { lessonId, blockId }
    const plan = await this.preparePinta(principal, ids, command, {
      signal,
      copyGeneration: generation,
    })
    if (plan.completed) return plan.result
    // The copied bytes must be the complete lesson drawing of the confirmed revision.
    const inspected = await owned(() =>
      this.deps.source.load(copiedLocation, plan.snapshot, { userId: profileId, blockId }, signal),
    )
    const confirmed = await owned(() => principal.download(lessonId, blockId))
    if (
      confirmed.item?.revision !== plan.snapshot.source.revision ||
      !isContentFingerprint(confirmed.item.contentFingerprint) ||
      confirmed.item.contentFingerprint !== inspected.fingerprint
    )
      throw new LearningConflictError()
    const authorize = async (checkSignal: AbortSignal) => {
      const current = await awaitWithSignal(
        () =>
          this.preparePinta(principal, ids, command, {
            signal: checkSignal,
            copyGeneration: generation,
          }),
        checkSignal,
      )
      if (current.completed) throw new AlreadyDelivered(current.result)
      if (stableJson(current.snapshot) !== stableJson(plan.snapshot))
        throw new LearningConflictError()
    }
    try {
      await authorize(signal)
      const request = await owned(async () => principal.request())
      return await owned(() =>
        this.deps.execution.submit(
          request,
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

/**
 * C2b (Sistema Zero Escola): the badge delivers the drawing made in the lesson's Pinta block, from
 * the canonical lesson object confirmed in C1 (`SchoolLessonCreationsService.download`), with the
 * badge's explicit admission before the copy reservation (`CanonicalPintaLessonDelivery`).
 */
export class SchoolLessonDeliveryService {
  private readonly delivery: CanonicalPintaLessonDelivery
  private readonly gallery: CanonicalGalleryLessonDelivery
  constructor(
    private readonly deps: CanonicalPintaDeliveryDeps & {
      admission: Pick<SchoolLearningAdmissionService, 'prepare'>
      drafts: Pick<SchoolLessonCreationsService, 'download'>
      /** Private request for the forwarded claims; each effect resolves Auth again. */
      schoolRequest: (actor: SchoolLearningDeliveryActor) => SchoolLearningExecutionRequest
    },
  ) {
    this.delivery = new CanonicalPintaLessonDelivery(deps)
    this.gallery = new CanonicalGalleryLessonDelivery(deps)
  }

  /**
   * D3: the badge chooses among the works of THE SAME LESSON (the C1 objects of the lesson's
   * editors of the gallery's tool), with the explicit admission before the copy reservation.
   */
  private galleryPrincipal(
    target: SchoolLessonDeliveryTarget,
  ): CanonicalGalleryDeliveryPrincipal<SchoolLearningExecutionRequest> {
    const pinta = this.principal(target)
    return {
      profileId: pinta.profileId,
      request: pinta.request,
      admit: pinta.admit,
      download: (tool, lessonId, blockId) =>
        this.deps.drafts.download({ actor: target.actor, tool, blockId, lessonId }),
    }
  }

  prepareGallery(
    targetInput: SchoolLessonDeliveryTarget,
    commandInput: SchoolLessonGalleryDeliveryInput,
    options: { signal?: AbortSignal; copyGeneration?: string } = {},
  ): Promise<SchoolGalleryDeliveryPlan> {
    const target = SchoolLessonDeliveryTargetSchema.parse(targetInput)
    return this.gallery.prepareGallery(this.galleryPrincipal(target), target, commandInput, options)
  }

  /** Private transport only: the BFF has copied this generation and checked the copied bytes. */
  commitGallery(
    targetInput: SchoolLessonDeliveryTarget,
    commandInput: SchoolLessonGalleryDeliveryInput,
    verified: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ): Promise<Receipt> {
    const target = SchoolLessonDeliveryTargetSchema.parse(targetInput)
    return this.gallery.commitGallery(
      this.galleryPrincipal(target),
      target,
      commandInput,
      verified,
      options,
    )
  }

  private principal(
    target: SchoolLessonDeliveryTarget,
  ): CanonicalPintaDeliveryPrincipal<SchoolLearningExecutionRequest> {
    const profileId = target.actor.school.profileId
    return {
      profileId,
      request: () => this.deps.schoolRequest(target.actor),
      download: (lessonId, blockId) =>
        this.deps.drafts.download({ actor: target.actor, tool: 'lesson-pinta', blockId, lessonId }),
      admit: async (request) => {
        const admission = await this.deps.admission.prepare(request)
        if (admission.profileId !== profileId) throw new LearningIdentityUnavailableError()
      },
    }
  }

  preparePinta(
    targetInput: SchoolLessonDeliveryTarget,
    commandInput: PintaLessonDeliveryInput,
    options: { signal?: AbortSignal; copyGeneration?: string } = {},
  ): Promise<SchoolPintaDeliveryPlan> {
    const target = SchoolLessonDeliveryTargetSchema.parse(targetInput)
    return this.delivery.preparePinta(this.principal(target), target, commandInput, options)
  }

  /** Private transport only: the BFF has copied this exact generation from the derived source. */
  commitPinta(
    targetInput: SchoolLessonDeliveryTarget,
    commandInput: PintaLessonDeliveryInput,
    location: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ): Promise<Receipt> {
    const target = SchoolLessonDeliveryTargetSchema.parse(targetInput)
    return this.delivery.commitPinta(
      this.principal(target),
      target,
      commandInput,
      location,
      options,
    )
  }
}
