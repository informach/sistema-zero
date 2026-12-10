import { randomUUID } from 'node:crypto'
import {
  creationPartStorageKey,
  creationStorageKey,
  isContentFingerprint,
} from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { DomainError, ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import { schoolLessonGalleryWorks } from '@sistemazero/core/institutions'
import {
  GalleryCopyGenerationSchema,
  type GallerySubmission,
  type GallerySubmissionItem,
  galleryCopyItemPrefix,
  isGalleryBlock,
  isGallerySubmission,
  type SchoolLessonGalleryDeliveryInput,
  SchoolLessonGalleryDeliveryInputSchema,
  SchoolLessonGalleryVerifiedSchema,
} from '@sistemazero/core/learning'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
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
import type { NativeLearningExecutionRequest } from '../learning/learning-execution-request'
import type { AuthorizedLearningLesson } from '../learning/learning-lesson-authorization'
import type { SchoolLessonCreationsService } from './school-lesson-creations.service'

type Receipt = { submittedAt: string; passed?: boolean; score?: number }
/**
 * Revisão do D3: quantos objetos confirmados dos trabalhos escolhidos são lidos ao mesmo tempo.
 * Cada leitura é uma autorização inteira (a fonte atual no Auth, a aula e a sequência), presa ao
 * bloco dela; 12 em fila passariam do prazo da borda (15 s).
 */
export const SCHOOL_GALLERY_DOWNLOADS_AT_ONCE = 4
/** The lesson object tool that holds the work of each editor the gallery offers. */
export type SchoolLessonGalleryTool = 'lesson-studio' | 'lesson-pinta'

/** One chosen work: the confirmed canonical revision, its fingerprint and its numbered parts. */
export interface SchoolLessonGalleryWork {
  itemId: string
  revision: number
  contentFingerprint: string
  parts: { hash: string; bytes: number; rev: number }[]
}

export type SchoolGalleryDeliveryPlan =
  | { completed: true; result: Receipt }
  | {
      completed: false
      copyGeneration: string
      snapshot: GallerySubmission
      copies: { source: string; destination: string }[]
      /** The private source the BFF uses to derive the only addresses it may copy from. */
      source: { identity: LearningStorageIdentity; generationCreatedAt: string }
      /** What the BFF must find in the copied bytes of each work (in the snapshot order). */
      works: SchoolLessonGalleryWork[]
    }

class AlreadyDelivered extends DomainError {
  readonly code = 'SCHOOL_GALLERY_ALREADY_DELIVERED'
  constructor(readonly result: Receipt) {
    super('This lesson gallery request is already delivered.')
  }
}

/**
 * Revisão do D3: lê cada escolha com no máximo `limit` leituras ao mesmo tempo, guardando o
 * resultado na posição da escolha. A primeira falha cancela as leituras em andamento e as que
 * faltam, e é ela que sobe.
 */
async function readConcurrently<Input, Output>(
  inputs: readonly Input[],
  limit: number,
  owner: AbortSignal,
  read: (input: Input, signal: AbortSignal) => Promise<Output>,
): Promise<Output[]> {
  const results = new Array<Output>(inputs.length)
  const stop = new AbortController()
  const signal = AbortSignal.any([owner, stop.signal])
  let cursor = 0
  const worker = async () => {
    while (cursor < inputs.length) {
      signal.throwIfAborted()
      const index = cursor++
      const input = inputs[index]
      if (input === undefined) return
      try {
        results[index] = await read(input, signal)
      } catch (error) {
        stop.abort(error)
        throw error
      }
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(limit, inputs.length) }, worker))
  } finally {
    stop.abort()
  }
  return results
}

const NOT_SAVED =
  'Guarde o trabalho na aula antes de enviar. Se ele mudou, abra a galeria de novo e escolha outra vez.'
const NOT_THIS_LESSON = 'Escolha só trabalhos feitos nesta aula.'

/** The confirmed canonical lesson object of a block and its private source (C1/C3b drafts). */
type CanonicalLessonDraftDownload = Awaited<ReturnType<SchoolLessonCreationsService['download']>>

/**
 * D3: who delivers the lesson's gallery from the works of the same lesson. The badge (tablet) and
 * the profile session at home of a profile taken from the school share the protocol; each one says
 * how to resolve its request, read its canonical objects and pass the admission before the first
 * write (the badge admits; home only checks).
 */
export interface CanonicalGalleryDeliveryPrincipal<
  Request extends NativeLearningExecutionRequest = NativeLearningExecutionRequest,
> {
  readonly profileId: string
  /** The canonical writer's request, with the current Auth source (fresh on every call). */
  request(): Request | Promise<Request>
  /** The lesson's scope must be this session's (the home session: the school origin only). */
  assertScope?(scope: AuthorizedLearningLesson): void
  /** The confirmed canonical object of this profile and block, with the private source. */
  download(
    tool: SchoolLessonGalleryTool,
    lessonId: string,
    blockId: string,
  ): Promise<CanonicalLessonDraftDownload>
  /** Before the first write (the copy reservation). */
  admit(request: Request, scope: AuthorizedLearningLesson): Promise<void>
}

export interface CanonicalGalleryDeliveryDeps {
  execution: Pick<LearningExecutionService, 'authorizeLesson' | 'submit'>
  sections: Pick<LearnerSectionProgressionService, 'assertBlock' | 'assertSubmissionBlock'>
  submissions: Pick<LearningSubmissionRepository, 'find'>
  copies: Pick<LearningGalleryCopyRepository, 'reserve' | 'assertActive'>
  id?: () => string
}

/**
 * D3 (Sistema Zero Escola): the lesson's gallery block on the school tablet and, at home, for the
 * profile taken from the school. The child chooses among the works of THE SAME LESSON: the
 * confirmed canonical lesson objects (C1 on the tablet, C3b at home) of the lesson's editors of the
 * gallery's tool (`schoolLessonGalleryWorks`, core). Never a free-tool creation.
 *
 * - Order: write-free authorization (lesson, seat or license, sequence lock and final part), each
 *   chosen block of THIS lesson and its confirmed object (the key re-derived), the admission (the
 *   badge admits; home only checks), the copy reservation.
 * - The copy protocol is the account's (one immutable copy per generation, with retention). The BFF
 *   copies from the derived source and checks the copied bytes against each fingerprint; the
 *   submission goes through the canonical writer (`LearningExecutionService.submit`), and the SQL
 *   (`assertLearningSubmissionSource`) checks the canonical objects again by the delivery context.
 * - Nothing is published: no mural, gallery, Hub post, remix or public link.
 */
export class CanonicalGalleryLessonDelivery {
  constructor(private readonly deps: CanonicalGalleryDeliveryDeps) {}

  async prepareGallery<Request extends NativeLearningExecutionRequest>(
    principal: CanonicalGalleryDeliveryPrincipal<Request>,
    target: { lessonId: string; blockId: string },
    commandInput: SchoolLessonGalleryDeliveryInput,
    options: { signal?: AbortSignal; copyGeneration?: string } = {},
  ): Promise<SchoolGalleryDeliveryPlan> {
    const parsed = SchoolLessonGalleryDeliveryInputSchema.safeParse(commandInput)
    if (!parsed.success) throw new ValidationError('O pedido de entrega da galeria é inválido.')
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
    // Write-free authorization first: lesson, seat or license, sequence lock and block.
    const scope = await owned(() =>
      this.deps.execution.authorizeLesson(request, lessonId, 'execute'),
    )
    if (scope.privileged || scope.context.kind !== 'learner_profile')
      throw new LearningIdentityUnavailableError()
    principal.assertScope?.(scope)
    const block = scope.lesson.blocks.find((item) => item.id === blockId)
    if (hasComingSoonBlock(scope.lesson.blocks) || !block) throw new LessonNotFoundError()
    // Revisão do D3: a galeria de experimento não entrega (como o Pinta de experimento), e recusa
    // antes de ler os trabalhos, de admitir e de reservar a cópia.
    if (!isGalleryBlock(block.content) || block.content.purpose === 'experiment')
      throw new ValidationError('Esta atividade não recebe trabalhos da galeria.')
    const tool = block.content.kind,
      config = block.content.gallery
    const inspection = await owned(() =>
      this.deps.sections.assertBlock(scope.context, scope.lesson, blockId),
    )
    this.deps.sections.assertSubmissionBlock(inspection, blockId)
    if (block.contentRevision !== command.revision) throw new LearningConflictError()
    const selection = command.items.map((item) => ({
      itemId: item.itemId.toLowerCase(),
      revision: item.revision,
    }))
    if (
      selection.length < config.minItems ||
      selection.length > config.maxItems ||
      new Set(selection.map((item) => item.itemId)).size !== selection.length
    )
      throw new ValidationError(
        `Escolha de ${config.minItems} a ${config.maxItems} trabalhos diferentes desta aula.`,
      )
    // Only the works of THIS lesson: the editors of the gallery's tool (the core rule).
    const offered = new Set(
      schoolLessonGalleryWorks(scope.lesson.blocks, tool).map((item) => item.id),
    )
    if (selection.some((item) => !offered.has(item.itemId)))
      throw new ValidationError(NOT_THIS_LESSON)
    // A retry of an accepted request answers with the stored receipt.
    const previous = await owned(() => this.deps.submissions.find(scope.context, lessonId, blockId))
    if (
      previous &&
      isGallerySubmission(previous.project) &&
      previous.project.requestId === command.requestId
    ) {
      if (
        stableJson(previous.project.items.map(({ itemId, revision }) => ({ itemId, revision }))) !==
        stableJson(selection)
      )
        throw new LearningConflictError()
      scope.assertCurrent()
      return { completed: true, result: gallerySubmissionReceipt(previous) }
    }
    // Each source: the confirmed canonical object of this profile and block, re-derived.
    const lessonTool: SchoolLessonGalleryTool = tool === 'studio' ? 'lesson-studio' : 'lesson-pinta'
    let source: { identity: LearningStorageIdentity; generationCreatedAt: string } | null = null
    const chosen: Array<{
      work: SchoolLessonGalleryWork
      name: string
      kind: string
      storageRef: string
      key: (revision: number, part?: string) => string
    }> = []
    // Revisão do D3: os objetos confirmados são lidos em paralelo, no máximo 4 por vez, e conferidos
    // na ordem da escolha. Cada leitura é a autorização própria do bloco (a do serviço dos rascunhos
    // é presa à seleção e vale 2 s; reaproveitar entre blocos não é seguro). A primeira falha para
    // as outras.
    const drafts = await readConcurrently(
      selection,
      SCHOOL_GALLERY_DOWNLOADS_AT_ONCE,
      signal,
      (selected, reading) =>
        awaitWithSignal(() => principal.download(lessonTool, lessonId, selected.itemId), reading),
    )
    for (const [index, selected] of selection.entries()) {
      const draft = drafts[index]
      if (!draft) throw new ValidationError(NOT_SAVED)
      const identity = LearningStorageIdentitySchema.parse(draft.source.identity),
        generationCreatedAt = draft.source.generationCreatedAt,
        item = draft.item,
        fingerprint = item?.contentFingerprint,
        storageRef = draft.storageRef
      if (identity.kind !== 'learner_profile' || identity.profileId !== profileId)
        throw new LearningIdentityUnavailableError()
      if (
        source &&
        (stableJson(source.identity) !== stableJson(identity) ||
          source.generationCreatedAt !== generationCreatedAt)
      )
        throw new LearningConflictError()
      source = { identity, generationCreatedAt }
      const key = (revision: number, part?: string) =>
        canonicalLessonCreationObjectKey(
          identity,
          generationCreatedAt,
          part
            ? creationPartStorageKey(profileId, lessonTool, selected.itemId, part, revision, 'kids')
            : creationStorageKey(profileId, lessonTool, selected.itemId, revision, 'kids'),
        )
      if (
        !item ||
        item.tool !== lessonTool ||
        item.itemId !== selected.itemId ||
        item.revision !== selected.revision ||
        // Sem a impressão do objeto confirmado não há o que conferir nos bytes da cópia.
        !isContentFingerprint(fingerprint) ||
        (lessonTool === 'lesson-pinta' && (item.formatVersion !== 8 || draft.parts.length !== 0)) ||
        !storageRef ||
        storageRef !== key(item.revision)
      )
        throw new ValidationError(NOT_SAVED)
      chosen.push({
        work: {
          itemId: selected.itemId,
          revision: item.revision,
          contentFingerprint: fingerprint,
          parts: draft.parts.map(({ hash, bytes, rev }) => ({ hash, bytes, rev })),
        },
        name: item.name,
        kind: item.kind,
        storageRef,
        key,
      })
    }
    if (!source) throw new ValidationError(NOT_SAVED)
    // The admission precedes the first write (the copy reservation).
    await owned(() => principal.admit(request, scope))
    scope.assertCurrent()
    const generation = options.copyGeneration ?? (this.deps.id ?? randomUUID)()
    if (!GalleryCopyGenerationSchema.safeParse(generation).success)
      throw new ValidationError('A tentativa de cópia da galeria é inválida.')
    const copies: { source: string; destination: string }[] = []
    const items: GallerySubmissionItem[] = chosen.map(({ work, name, kind, storageRef, key }) => {
      const prefix = galleryCopyItemPrefix({
        userId: profileId,
        blockId,
        requestId: command.requestId,
        generation,
        itemId: work.itemId,
        revision: work.revision,
      })
      const item: GallerySubmissionItem = {
        itemId: work.itemId,
        revision: work.revision,
        name,
        kind,
        storageKey: `${prefix}/project.gz`,
        parts: work.parts.map((part) => ({
          hash: part.hash,
          storageKey: `${prefix}/parts/${part.hash}.gz`,
        })),
        // Revisão do D3: a impressão que o BFF confere nos bytes da cópia fica na entrega, e o SQL
        // (`assertLearningSubmissionSource`) compara com a linha canônica do trabalho, sob a trava.
        contentFingerprint: work.contentFingerprint,
      }
      copies.push({ source: storageRef, destination: item.storageKey })
      for (const part of work.parts)
        copies.push({
          source: key(part.rev, part.hash),
          destination: `${prefix}/parts/${part.hash}.gz`,
        })
      return item
    })
    const snapshot: GallerySubmission = {
      kind: 'gallery-delivery',
      version: 1,
      requestId: command.requestId,
      copyGeneration: generation,
      tool,
      items,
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
      copies,
      source,
      works: chosen.map(({ work }) => work),
    }
  }

  /**
   * Private transport only: the BFF has copied this exact generation from the derived sources and
   * checked the copied bytes of each work against its confirmed fingerprint (`verified`).
   */
  async commitGallery<Request extends NativeLearningExecutionRequest>(
    principal: CanonicalGalleryDeliveryPrincipal<Request>,
    target: { lessonId: string; blockId: string },
    commandInput: SchoolLessonGalleryDeliveryInput,
    verifiedInput: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ): Promise<Receipt> {
    const command = SchoolLessonGalleryDeliveryInputSchema.parse(commandInput),
      verified = SchoolLessonGalleryVerifiedSchema.parse(structuredClone(verifiedInput)),
      generation = GalleryCopyGenerationSchema.parse(options.copyGeneration),
      lessonId = target.lessonId.toLowerCase(),
      blockId = target.blockId.toLowerCase(),
      signal = AbortSignal.any([
        AbortSignal.timeout(50_000),
        ...(options.signal ? [options.signal] : []),
      ]),
      owned = <T>(work: () => Promise<T>) => awaitWithSignal(work, signal)
    const ids = { lessonId, blockId }
    const plan = await this.prepareGallery(principal, ids, command, {
      signal,
      copyGeneration: generation,
    })
    if (plan.completed) return plan.result
    // The BFF read the copies: what it checked must be exactly the confirmed works of the plan and
    // the fingerprints the snapshot records (the SQL compares those with the canonical rows).
    const checked = stableJson(
      verified.map(({ itemId, revision, contentFingerprint }) => ({
        itemId: itemId.toLowerCase(),
        revision,
        contentFingerprint,
      })),
    )
    if (
      checked !==
        stableJson(
          plan.works.map(({ itemId, revision, contentFingerprint }) => ({
            itemId,
            revision,
            contentFingerprint,
          })),
        ) ||
      checked !==
        stableJson(
          plan.snapshot.items.map(({ itemId, revision, contentFingerprint }) => ({
            itemId,
            revision,
            contentFingerprint,
          })),
        )
    )
      throw new LearningConflictError()
    const authorize = async (checkSignal: AbortSignal) => {
      const current = await awaitWithSignal(
        () =>
          this.prepareGallery(principal, ids, command, {
            signal: checkSignal,
            copyGeneration: generation,
          }),
        checkSignal,
      )
      if (current.completed) throw new AlreadyDelivered(current.result)
      if (
        stableJson(current.snapshot) !== stableJson(plan.snapshot) ||
        stableJson(current.works) !== stableJson(plan.works)
      )
        throw new LearningConflictError()
    }
    try {
      const request = await owned(async () => principal.request())
      return await owned(() =>
        this.deps.execution.submit(
          request,
          {
            operationId: command.requestId,
            lessonId,
            blockId,
            revision: command.revision,
            kind: plan.snapshot.tool,
            project: plan.snapshot,
            ...(command.message !== undefined ? { message: command.message } : {}),
            ...(command.messageSpoken !== undefined
              ? { messageSpoken: command.messageSpoken }
              : {}),
          },
          {
            signal,
            gallery: {
              snapshot: plan.snapshot,
              // O gravador canônico não roda objetivos sobre a galeria; os bytes foram
              // conferidos no BFF contra a impressão de cada trabalho.
              projectForChecks: null,
              revision: command.revision,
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
