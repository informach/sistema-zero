import { pensaContentFingerprint } from '@sistemazero/core/creations/pensa-content-fingerprint'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  isGallerySubmission,
  isPintaLessonDelivery,
  pintaLessonDeliveryForOwner,
} from '@sistemazero/core/learning'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { submissionBlockNotFoundError } from '../../domain/course/course.errors'
import { hasComingSoonBlock, type SubmissionBlockKind } from '../../domain/course/lesson-block'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import { learningStoragePrincipalKey } from '../../domain/learning/learning-storage-principal'
import { lessonProjectViewerId } from '../../domain/learning/lesson-project-viewer'
import {
  assertSubmissionDocumentSize,
  assertSubmissionTriangleLimit,
  prepareInlineSubmissionDocument,
  submissionNote,
} from '../../domain/learning/submission-document'
import type { LearningLessonDraftReader } from '../../domain/ports/learning-lesson-draft-reader.port'
import type { LearningStudioBindingRepository } from '../../domain/ports/learning-studio-binding-repository.port'
import type {
  LearningSubmissionDeliveryCommand,
  LearningSubmissionDeliveryRepository,
} from '../../domain/ports/learning-submission-delivery-repository.port'
import type { LearningSubmissionRepository } from '../../domain/ports/learning-submission-repository.port'
import type { SubmitStudioProjectOptions } from '../submit-studio-project/submit-studio-project.service'
import type { LearnerSectionProgressionService } from './learner-section-progression.service'
import type { AuthorizedLearningLesson } from './learning-lesson-authorization'

export interface LearnerSubmissionInput {
  operationId: string
  lessonId: string
  blockId: string
  revision: string
  kind: SubmissionBlockKind
  project: unknown
  message?: string | null
  messageSpoken?: boolean
  fingerprint?: string | null
}

/** Validação pedagógica compartilhada; efeito composto e origem nativos, sem conta pagadora presumida. */
export class LearnerSubmissionService {
  constructor(
    private readonly deps: {
      sections: LearnerSectionProgressionService
      bindings: Pick<LearningStudioBindingRepository, 'prepare'>
      drafts: LearningLessonDraftReader
      submissions: Pick<LearningSubmissionRepository, 'find'>
      delivery: LearningSubmissionDeliveryRepository
    },
  ) {}

  /** Recupera o efeito já aceito; seu prêmio foi gravado atomicamente na entrega. */
  async acknowledge(
    authorize: () => Promise<AuthorizedLearningLesson>,
    input: LearningSubmissionDeliveryCommand,
  ) {
    const { project, ...metadata } = input,
      command = { ...metadata, project: copyStudioProjectJson(project) },
      scope = await authorize()
    if (scope.privileged)
      throw new ForbiddenError('A prévia da equipe não entrega trabalho de aluno.')
    if (scope.lesson.id !== command.lessonId) throw new LearningConflictError()
    const receipt = await this.deps.delivery.findReceipt(scope.context, command)
    if (!receipt) return null
    scope.assertCurrent()
    return { submittedAt: receipt.submittedAt.toISOString() }
  }

  async execute(
    authorize: () => Promise<AuthorizedLearningLesson>,
    input: LearnerSubmissionInput,
    trusted: Pick<SubmitStudioProjectOptions, 'signal' | 'gallery' | 'pintaDocument'> = {},
  ) {
    const { project: projectInput, ...metadataInput } = input
    const captured = {
        ...structuredClone(metadataInput),
        project: copyStudioProjectJson(projectInput),
      },
      options = {
        ...trusted,
        gallery: trusted.gallery
          ? { ...trusted.gallery, snapshot: structuredClone(trusted.gallery.snapshot) }
          : undefined,
        pintaDocument: trusted.pintaDocument
          ? { ...trusted.pintaDocument, snapshot: structuredClone(trusted.pintaDocument.snapshot) }
          : undefined,
      },
      signal = AbortSignal.any([
        ...(options.signal ? [options.signal] : []),
        AbortSignal.timeout(50_000),
      ]),
      id = IdentityUuidSchema.parse(captured.operationId),
      lessonId = IdentityUuidSchema.parse(captured.lessonId),
      blockId = IdentityUuidSchema.parse(captured.blockId),
      { note, noteSpoken } = submissionNote(captured.message, captured.messageSpoken === true)
    signal.throwIfAborted()
    let scope = await authorize()
    if (scope.privileged)
      throw new ForbiddenError('A prévia da equipe não entrega trabalho de aluno.')
    const key = learningStoragePrincipalKey,
      originalKey = key(scope.context),
      originalCourseId = scope.course.id,
      owner =
        scope.context.kind === 'adult_account'
          ? {
              userId: scope.context.accountId,
              accountId: scope.context.accountId,
              subjectKind: 'adult_account' as const,
            }
          : {
              userId: scope.context.scope.identity.profileId,
              accountId: scope.context.scope.identity.creatorAccountSnapshotId,
              subjectKind: 'learner_profile' as const,
            },
      document =
        options.pintaDocument &&
        pintaLessonDeliveryForOwner(options.pintaDocument.snapshot, {
          userId: owner.userId,
          blockId,
        })
    if (
      scope.lesson.id !== lessonId ||
      (options.pintaDocument &&
        (!document ||
          captured.kind !== 'pinta' ||
          options.gallery ||
          !/^v[12]:[a-f0-9]{64}$/.test(options.pintaDocument.fingerprint)))
    )
      throw new LearningConflictError()
    if (
      (isGallerySubmission(captured.project) && !options.gallery) ||
      (isPintaLessonDelivery(captured.project) && !document)
    )
      throw new ValidationError('Use a entrega autorizada desta atividade.')
    const prepared =
        document || options.gallery
          ? { project: document ?? options.gallery?.snapshot, triangleCount: null }
          : prepareInlineSubmissionDocument(
              captured.kind,
              captured.kind === 'studio'
                ? copyStudioProjectJson(captured.project)
                : captured.project,
            ),
      pensaFingerprint =
        captured.kind === 'pensa' ? await pensaContentFingerprint(prepared.project) : null,
      command: LearningSubmissionDeliveryCommand = {
        id,
        lessonId,
        blockId,
        kind: captured.kind,
        revision: captured.revision,
        project: prepared.project,
        message: note,
        messageSpoken: noteSpoken,
        contentFingerprint:
          options.pintaDocument?.fingerprint ??
          (options.gallery ? null : (pensaFingerprint ?? captured.fingerprint ?? null)),
      }
    if (
      captured.kind === 'pensa' &&
      captured.fingerprint &&
      captured.fingerprint !== pensaFingerprint
    )
      throw new ValidationError('O quadro mudou antes do envio. Confira e envie de novo.')
    assertSubmissionDocumentSize(captured.kind, command.project)
    const accepted = await this.deps.delivery.findReceipt(scope.context, command)
    if (accepted) {
      scope.assertCurrent()
      signal.throwIfAborted()
      return { submittedAt: accepted.submittedAt.toISOString() }
    }
    const qualify = async () => {
      signal.throwIfAborted()
      const inspection = await this.deps.sections.assertBlock(scope.context, scope.lesson, blockId),
        { facts } = inspection,
        block = scope.lesson.blocks.find((item) => item.id === blockId),
        content = block?.content
      if (
        !block ||
        !content ||
        (content.kind !== 'studio' &&
          content.kind !== 'pinta' &&
          content.kind !== 'molda' &&
          content.kind !== 'pensa')
      )
        throw submissionBlockNotFoundError(captured.kind)
      if (
        content.kind !== captured.kind ||
        // Exploração não recebe entrega em NENHUM dos três tipos (o Molda também declara `purpose`).
        content.purpose === 'experiment' ||
        hasComingSoonBlock(scope.lesson.blocks)
      )
        throw submissionBlockNotFoundError(captured.kind)
      // A entrega só entra pela parte final do projeto, já aberta (423 fora dela), como no
      // serviço legado: estar acessível como espaço de trabalho não basta. Vem DEPOIS do 404 do
      // bloco de outro tipo, na mesma ordem de antes.
      this.deps.sections.assertSubmissionBlock(inspection, blockId)
      if (block.contentRevision !== captured.revision) throw new LearningConflictError()
      if (
        Boolean((content.kind === 'studio' || content.kind === 'pinta') && content.gallery) !==
        Boolean(options.gallery)
      )
        throw new ValidationError('Use a seleção da galeria para enviar esta atividade.')
      if (options.gallery && options.gallery.revision !== captured.revision)
        throw new LearningConflictError()
      if (document && document.blockRevision !== captured.revision)
        throw new LearningConflictError()
      assertSubmissionTriangleLimit(
        prepared.triangleCount,
        content.kind === 'molda' ? content.maxTriangles : undefined,
      )
      if (captured.kind === 'studio' && !options.gallery) {
        const baseline = await this.deps.bindings.prepare(
          scope.context,
          { lessonId, blockId },
          facts.publication,
        )
        if (studioProjectContinuityIssue(command.project, baseline.configuration.initialProject))
          throw new ValidationError(
            'O projeto enviado não corresponde ao ambiente desta aula. Seu trabalho foi preservado.',
          )
        if (
          command.project &&
          typeof command.project === 'object' &&
          'programmingLanguage' in command.project &&
          command.project.programmingLanguage === 'python' &&
          (!baseline.bound ||
            !('id' in command.project) ||
            // C2b: no tablet da escola o projeto é guardado pela sessão do crachá.
            command.project.id !==
              lessonStudioProjectId(blockId, lessonProjectViewerId(scope.context)))
        )
          throw new LearningConflictError()
      }
      if (captured.kind === 'pinta' && !options.gallery && !document) {
        const [saved, drafts] = await Promise.all([
          this.deps.submissions.find(scope.context, lessonId, blockId),
          // Lote V6 (decisão): a guarda do envio antigo segue a régua antiga no perfil da escola
          // (desde o lote V8, a de todo perfil: o canônico com a fonte em `canonical`).
          this.deps.drafts.read(scope.context, lessonId, 'lesson-pinta', [blockId], {
            schoolProfile: 'legacy',
          }),
        ])
        if (
          isPintaLessonDelivery(saved?.project) ||
          drafts.some((draft) => draft.formatVersion >= 8)
        )
          throw new ValidationError(
            'Atualize a página para enviar o desenho completo. Seu trabalho foi preservado.',
          )
      }
      scope.assertCurrent()
      return facts.publication
    }
    let publication = await qualify()
    if (options.gallery || options.pintaDocument) {
      if (options.gallery && !options.gallery.authorize) throw new LearningConflictError()
      await (options.gallery?.authorize ?? options.pintaDocument?.authorize)?.(signal)
      const fresh = await authorize()
      if (
        fresh.privileged ||
        fresh.course.id !== originalCourseId ||
        key(fresh.context) !== originalKey
      )
        throw new LearningConflictError()
      scope = fresh
      publication = await qualify()
    }
    signal.throwIfAborted()
    const receipt = await this.deps.delivery.deliver(scope.context, command, publication)
    scope.assertCurrent()
    signal.throwIfAborted()
    return { submittedAt: receipt.submittedAt.toISOString() }
  }
}
