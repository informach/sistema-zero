import { canonicalJson } from '@sistemazero/core/creations'
import {
  type CanonicalCreationViewer,
  canonicalCreationViewerForIdentity,
} from '@sistemazero/core/creations/storage-owner'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  type GalleryDeliveryInput,
  type GalleryDeliveryPlan,
  isGallerySubmission,
  isPintaLessonDelivery,
  type PintaLessonDeliveryInput,
  type PintaLessonDeliveryPlan,
} from '@sistemazero/core/learning'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import { learningStoragePrincipalKey } from '../../domain/learning/learning-storage-principal'
import { isSchoolOriginLearningStorageContext } from '../../domain/learning/school-origin-learning-storage-context'
import { submissionNote } from '../../domain/learning/submission-document'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { CreationSourceModeReader } from '../../domain/ports/creation-source-mode.port'
import type { GalleryCopyAttempt } from '../../domain/ports/gallery-copy-repository.port'
import type { LearningCourseProgressReader } from '../../domain/ports/learning-course-progress-reader.port'
import type { LearningCreationReader } from '../../domain/ports/learning-creation-reader.port'
import type { LearningGalleryCopyRepository } from '../../domain/ports/learning-gallery-copy-repository.port'
import type { LearningSubmissionDeliveryRepository } from '../../domain/ports/learning-submission-delivery-repository.port'
import type { LearningSubmissionRepository } from '../../domain/ports/learning-submission-repository.port'
import type { StudioSubmissionRepository } from '../../domain/ports/studio-submission-repository.port'
import { SchoolOriginGalleryDeliveryClosedError } from '../../domain/school-access/school-access.errors'
import { stableJson } from '../../domain/shared/stable-json'
import type { SubmitStudioProjectService } from '../submit-studio-project/submit-studio-project.service'
import { GalleryDeliveryService } from './gallery-delivery.service'
import type { LearnerSectionProgressionService } from './learner-section-progression.service'
import type { LearnerSubmissionService } from './learner-submission.service'
import type { AuthorizedLearningLesson } from './learning-lesson-authorization'
import { PintaLessonDeliveryService } from './pinta-lesson-delivery.service'
import type { PintaLessonSourceService } from './pinta-lesson-source.service'
import type { StudioGallerySourceService } from './studio-gallery-source.service'

type Request = GalleryDeliveryInput & { messageSpoken?: boolean }
type AnyInput = Request | PintaLessonDeliveryInput
const identityKey = learningStoragePrincipalKey

/** Reutiliza o protocolo de arquivos; todas as portas de autoridade, persistência e origem são nativas. */
export class LearnerGalleryDeliveryService {
  constructor(
    private readonly deps: {
      courses: CourseRepository
      progress: LearningCourseProgressReader
      sections: LearnerSectionProgressionService
      creations: LearningCreationReader
      copies: LearningGalleryCopyRepository
      submissions: Pick<LearningSubmissionRepository, 'find'>
      delivery: LearningSubmissionDeliveryRepository
      submit: Pick<LearnerSubmissionService, 'execute' | 'acknowledge'>
      studioSource: Pick<StudioGallerySourceService, 'load'>
      pintaSource: Pick<PintaLessonSourceService, 'load'>
      /**
       * Virada, lote V8: o modo da fonte das criações, lido só para o perfil de origem da escola em
       * casa (a galeria de sempre abre para ele com a fonte em `canonical`). Sem a porta, ou com a
       * leitura falhando, a recusa de antes.
       */
      creationSource?: CreationSourceModeReader
    },
  ) {}

  /** Lote V8: a galeria de sempre do perfil de origem da escola em casa só abre em `canonical`. */
  private async schoolOriginGalleryOpen() {
    const reader = this.deps.creationSource
    if (!reader) return false
    try {
      return (await reader.mode()) === 'canonical'
    } catch {
      return false
    }
  }

  private async protocol(
    authorize: () => Promise<AuthorizedLearningLesson>,
    lessonId: string,
    blockId: string,
    input: AnyInput,
    pinta: boolean,
  ) {
    let scope = await authorize()
    if (scope.privileged)
      throw new ForbiddenError('A prévia da equipe não entrega trabalho de aluno.')
    // Revisão do C3b: em casa, o perfil assumido da escola não entrega pela galeria de sempre (o mesmo
    // motivo do C2b: ela escolhe criações das ferramentas livres, que ele ainda não guarda na conta).
    // D3: a galeria da aula dele vai pelo caminho próprio, com os trabalhos desta aula.
    // Virada, lote V8: com a fonte em `canonical` esse perfil guarda as ferramentas livres no
    // canônico como qualquer perfil, e a galeria de sempre abre para ele: os leitores e a conferência
    // SQL da entrega (`assertLearningSubmissionSource`) leem o canônico dele. Em `legacy` e `frozen`,
    // a recusa de antes.
    if (
      !pinta &&
      isSchoolOriginLearningStorageContext(scope.context) &&
      !(await this.schoolOriginGalleryOpen())
    )
      throw new SchoolOriginGalleryDeliveryClosedError()
    const storage = scope.context,
      creationViewer =
        storage.kind === 'adult_account'
          ? canonicalCreationViewerForIdentity({
              kind: 'adult_account',
              accountId: storage.accountId,
            })
          : canonicalCreationViewerForIdentity(
              storage.scope.identity,
              'generationCreatedAt' in storage.scope
                ? storage.scope.generationCreatedAt
                : storage.scope.authCreatedAtUTC6,
            )
    const originalKey = identityKey(scope.context),
      courseId = scope.course.id,
      owner =
        scope.context.kind === 'adult_account'
          ? {
              userId: scope.context.accountId,
              accountId: scope.context.accountId,
              subjectKind: 'adult_account' as const,
              privileged: false,
              creationViewer,
            }
          : {
              userId: scope.context.scope.identity.profileId,
              accountId: scope.context.scope.identity.creatorAccountSnapshotId,
              subjectKind: 'learner_profile' as const,
              privileged: false,
              creationViewer,
            },
      currentKind = pinta
        ? 'pinta'
        : scope.lesson.blocks.find((block) => block.id === blockId)?.content.kind
    const { note, noteSpoken } = submissionNote(input.message, input.messageSpoken === true)
    const fresh = async () => {
      const next = await authorize()
      if (
        next.privileged ||
        identityKey(next.context) !== originalKey ||
        next.course.id !== courseId ||
        next.lesson.id !== lessonId
      )
        throw new LearningConflictError()
      scope = next
      return next
    }
    const accepted = async () => {
      const stored = await this.deps.delivery.lookup(scope.context, {
        id: input.requestId,
        lessonId,
        blockId,
        revision: input.revision,
      })
      if (!stored) return null
      const project = stored.command.project
      if (stored.command.message !== note || stored.command.messageSpoken !== noteSpoken)
        throw new LearningConflictError()
      if (pinta) {
        if (
          !('sourceRevision' in input) ||
          !isPintaLessonDelivery(project) ||
          project.source.revision !== input.sourceRevision ||
          project.blockRevision !== input.revision
        )
          throw new LearningConflictError()
      } else {
        if (
          !('items' in input) ||
          !isGallerySubmission(project) ||
          stableJson(
            project.items.map(({ itemId, revision, causalSha256 }) => ({
              itemId,
              revision,
              ...(causalSha256 === undefined ? {} : { causalSha256 }),
            })),
          ) !== stableJson(input.items)
        )
          throw new LearningConflictError()
      }
      const confirmed = await this.deps.submit.acknowledge(fresh, stored.command)
      if (!confirmed) throw new LearningConflictError()
      return confirmed
    }
    const previous = await accepted()
    if (previous) return { completed: previous, gallery: null, pinta: null, owner }
    const kind = currentKind
    if (kind !== 'studio' && kind !== 'pinta') throw new LearningConflictError()
    const checkOwner = (userId: string, accountId?: string | null) => {
      if (userId !== owner.userId || (accountId !== undefined && accountId !== owner.accountId))
        throw new LearningConflictError()
    }
    const access = {
        requireById: async (
          accountId: string | null,
          selectedCourseId: string,
          _preview?: boolean,
          userId?: string,
        ) => {
          if (selectedCourseId !== courseId) throw new LearningConflictError()
          checkOwner(userId ?? owner.userId, accountId)
          return { course: (await fresh()).course }
        },
      },
      progress = {
        listCompletedLessonIds: async (userId: string, selectedCourseId: string) => {
          checkOwner(userId)
          if (selectedCourseId !== courseId) throw new LearningConflictError()
          return (await this.deps.progress.read(scope.context, selectedCourseId)).completedLessonIds
        },
      },
      sections = {
        assertBlock: async (
          selected: { userId: string; accountId: string | null },
          _lesson: unknown,
          selectedBlock: string,
        ) => {
          checkOwner(selected.userId, selected.accountId)
          if (selectedBlock !== blockId) throw new LearningConflictError()
          await this.deps.sections.assertBlock(scope.context, scope.lesson, blockId)
        },
      },
      creations = {
        get: async (
          userId: string,
          tool: Parameters<LearningCreationReader['get']>[1],
          itemId: string,
          audience?: string,
        ) => {
          checkOwner(userId)
          if (audience !== (scope.context.kind === 'learner_profile' ? 'kids' : 'adult'))
            throw new LearningConflictError()
          return this.deps.creations.get(scope.context, tool, itemId)
        },
      },
      submissions: Pick<StudioSubmissionRepository, 'getOne'> = {
        getOne: async (userId, selectedBlock) => {
          checkOwner(userId)
          if (selectedBlock !== blockId) throw new LearningConflictError()
          const proof = await accepted(),
            row = await this.deps.submissions.find(scope.context, lessonId, blockId)
          if (
            row &&
            (isGallerySubmission(row.project) || isPintaLessonDelivery(row.project)) &&
            row.project.requestId === input.requestId &&
            !proof
          )
            throw new LearningConflictError()
          return row
        },
      },
      copyCommand = async (attempt: GalleryCopyAttempt) => {
        checkOwner(attempt.userId, attempt.accountId)
        if (attempt.blockId !== blockId) throw new LearningConflictError()
        const { facts } = await this.deps.sections.assertBlock(scope.context, scope.lesson, blockId)
        return {
          command: {
            lessonId,
            blockId,
            revision: input.revision,
            generation: attempt.generation,
            snapshot: attempt.snapshot,
          },
          publication: facts.publication,
        }
      },
      copies = {
        reserve: async (attempt: GalleryCopyAttempt) => {
          const { command, publication } = await copyCommand(attempt)
          await this.deps.copies.reserve(scope.context, command, publication)
        },
        assertActive: async (attempt: GalleryCopyAttempt) => {
          const { command, publication } = await copyCommand(attempt)
          await this.deps.copies.assertActive(scope.context, command, publication)
        },
      },
      submit: Pick<SubmitStudioProjectService, 'execute'> = {
        execute: async (userId, selectedLesson, selectedBlock, project, options = {}) => {
          checkOwner(userId, options.accountId)
          if (selectedLesson !== lessonId || selectedBlock !== blockId || options.kind !== kind)
            throw new LearningConflictError()
          return this.deps.submit.execute(
            fresh,
            {
              operationId: input.requestId,
              lessonId,
              blockId,
              revision: input.revision,
              kind,
              project,
              message: input.message,
              messageSpoken: input.messageSpoken,
            },
            options,
          )
        },
      },
      heads = {
        galleryItem: async (
          selected: CanonicalCreationViewer,
          item: { itemId: string; revision: number },
        ) => {
          checkOwner(selected.userId, selected.accountId)
          if (canonicalJson(selected) !== canonicalJson(creationViewer))
            throw new LearningConflictError()
          if (selected.audience !== (scope.context.kind === 'learner_profile' ? 'kids' : 'adult'))
            throw new LearningConflictError()
          return this.deps.creations.pintaHead(scope.context, item)
        },
      }
    return {
      completed: null,
      owner,
      gallery: new GalleryDeliveryService(
        this.deps.courses,
        access,
        progress,
        sections,
        creations,
        submissions,
        submit,
        copies,
        this.deps.studioSource,
        { heads },
      ),
      pinta: new PintaLessonDeliveryService(
        this.deps.courses,
        access,
        progress,
        sections,
        creations,
        submissions,
        submit,
        copies,
        this.deps.pintaSource,
      ),
    }
  }

  async galleryPrepare(
    authorize: () => Promise<AuthorizedLearningLesson>,
    lessonId: string,
    blockId: string,
    input: Request,
    options: { signal?: AbortSignal } = {},
  ): Promise<GalleryDeliveryPlan> {
    const captured = structuredClone(input),
      protocol = await this.protocol(authorize, lessonId, blockId, captured, false)
    if (protocol.completed) return { completed: true, result: protocol.completed }
    if (!protocol.gallery) throw new LearningConflictError()
    return protocol.gallery.prepare(protocol.owner, lessonId, blockId, captured, options)
  }
  async galleryCommit(
    authorize: () => Promise<AuthorizedLearningLesson>,
    lessonId: string,
    blockId: string,
    input: Request,
    project: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ) {
    const captured = structuredClone(input),
      protocol = await this.protocol(authorize, lessonId, blockId, captured, false)
    if (protocol.completed) return protocol.completed
    if (!protocol.gallery) throw new LearningConflictError()
    return protocol.gallery.commit(protocol.owner, lessonId, blockId, captured, project, options)
  }
  async pintaPrepare(
    authorize: () => Promise<AuthorizedLearningLesson>,
    lessonId: string,
    blockId: string,
    input: PintaLessonDeliveryInput,
    options: { signal?: AbortSignal } = {},
  ): Promise<PintaLessonDeliveryPlan> {
    const captured = structuredClone(input),
      protocol = await this.protocol(authorize, lessonId, blockId, captured, true)
    if (protocol.completed) return { completed: true, result: protocol.completed }
    if (!protocol.pinta) throw new LearningConflictError()
    return protocol.pinta.prepare(protocol.owner, lessonId, blockId, captured, options)
  }
  async pintaCommit(
    authorize: () => Promise<AuthorizedLearningLesson>,
    lessonId: string,
    blockId: string,
    input: PintaLessonDeliveryInput,
    source: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ) {
    const captured = structuredClone(input),
      protocol = await this.protocol(authorize, lessonId, blockId, captured, true)
    if (protocol.completed) return protocol.completed
    if (!protocol.pinta) throw new LearningConflictError()
    return protocol.pinta.commit(protocol.owner, lessonId, blockId, captured, source, options)
  }
}
