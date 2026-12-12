import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { LearnerGalleryDeliveryService } from './application/learning/learner-gallery-delivery.service'
import type { LearnerSectionProgressionService } from './application/learning/learner-section-progression.service'
import { LearnerSubmissionService } from './application/learning/learner-submission.service'
import type { LearningExecutionService } from './application/learning/learning-execution.service'
import type {
  LearningGalleryExecution,
  LearningPintaDeliveryExecution,
} from './application/learning/learning-gallery-execution'
import type { PintaLessonSourceService } from './application/learning/pinta-lesson-source.service'
import type { ResolveLearnerExecutionService } from './application/learning/resolve-learner-execution.service'
import { ResolveLearningDeliveryActorService } from './application/learning/resolve-learning-delivery-actor.service'
import type { StudioGallerySourceService } from './application/learning/studio-gallery-source.service'
import type { CourseRepository } from './domain/ports/course-repository.port'
import type { CurrentLearningActorAuthority } from './domain/ports/current-learning-actor-authority.port'
import type { OwnRegularSessionAuthority } from './domain/ports/own-regular-session-authority.port'
import { DrizzleCreationSourceModeReader } from './infrastructure/persistence/drizzle/creation-source-control'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleLearningCourseProgressReader } from './infrastructure/persistence/drizzle/learning-course-progress.reader'
import { DrizzleLearningCreationReader } from './infrastructure/persistence/drizzle/learning-creation.reader'
import { DrizzleLearningGalleryCopyRepository } from './infrastructure/persistence/drizzle/learning-gallery-copy.repository'
import { DrizzleLearningLessonDraftReader } from './infrastructure/persistence/drizzle/learning-lesson-draft.reader'
import { DrizzleLearningStudioBindingRepository } from './infrastructure/persistence/drizzle/learning-studio-binding.repository'
import { DrizzleLearningSubmissionRepository } from './infrastructure/persistence/drizzle/learning-submission.repository'
import { DrizzleLearningSubmissionDeliveryRepository } from './infrastructure/persistence/drizzle/learning-submission-delivery.repository'

/** Protocolo único de cópias, com sujeitos/autoridade atuais nas portas e nenhuma matrícula virtual. */
export function createLearningGalleryExecution(input: {
  db: Database
  clock: () => Date
  courses: CourseRepository
  execution: Pick<LearningExecutionService, 'authorizeLesson'>
  sections: LearnerSectionProgressionService
  learner: Pick<ResolveLearnerExecutionService, 'resolve'>
  regular: OwnRegularSessionAuthority
  currentActors?: CurrentLearningActorAuthority
  studioSource: Pick<StudioGallerySourceService, 'load'>
  pintaSource: Pick<PintaLessonSourceService, 'load'>
}): { gallery: LearningGalleryExecution; pintaDelivery: LearningPintaDeliveryExecution } {
  const { db, clock } = input,
    delivery = new DrizzleLearningSubmissionDeliveryRepository(db, clock),
    submissions = new DrizzleLearningSubmissionRepository(db, clock),
    resolver = new ResolveLearningDeliveryActorService({
      learner: input.learner,
      regular: input.regular,
      currentActors: input.currentActors,
      clock,
    }),
    service = new LearnerGalleryDeliveryService({
      courses: input.courses,
      progress: new DrizzleLearningCourseProgressReader(db, clock),
      sections: input.sections,
      creations: new DrizzleLearningCreationReader(db, clock),
      copies: new DrizzleLearningGalleryCopyRepository(db, clock),
      submissions,
      delivery,
      submit: new LearnerSubmissionService({
        sections: input.sections,
        bindings: new DrizzleLearningStudioBindingRepository(db, clock),
        drafts: new DrizzleLearningLessonDraftReader(db, clock),
        submissions,
        delivery,
      }),
      studioSource: input.studioSource,
      pintaSource: input.pintaSource,
      // Virada, lote V8: a galeria de sempre do perfil de origem da escola em casa abre em
      // `canonical` (o leitor com o registro da ativação).
      creationSource: new DrizzleCreationSourceModeReader(db),
    }),
    captureIds = (lessonId: string, blockId: string) => ({
      lessonId: IdentityUuidSchema.parse(lessonId),
      blockId: IdentityUuidSchema.parse(blockId),
    })
  return {
    gallery: {
      prepare: (request, lessonInput, blockInput, input, options) => {
        const { lessonId, blockId } = captureIds(lessonInput, blockInput),
          command = {
            ...structuredClone(input),
            requestId: IdentityUuidSchema.parse(input.requestId),
          }
        return service.galleryPrepare(
          () => inputAuthorization(request, lessonId),
          lessonId,
          blockId,
          command,
          options,
        )
      },
      commit: async (actor, lessonInput, blockInput, commandInput, project, options) => {
        const { lessonId, blockId } = captureIds(lessonInput, blockInput),
          command = {
            ...structuredClone(commandInput),
            requestId: IdentityUuidSchema.parse(commandInput.requestId),
          },
          capturedProject = copyStudioProjectJson(project),
          capturedOptions = {
            ...options,
            copyGeneration: IdentityUuidSchema.parse(options.copyGeneration),
          },
          request = await resolver.resolve(actor)
        return service.galleryCommit(
          () => inputAuthorization(request, lessonId),
          lessonId,
          blockId,
          command,
          capturedProject,
          capturedOptions,
        )
      },
    },
    pintaDelivery: {
      prepare: (request, lessonInput, blockInput, commandInput, options) => {
        const { lessonId, blockId } = captureIds(lessonInput, blockInput),
          command = {
            ...structuredClone(commandInput),
            requestId: IdentityUuidSchema.parse(commandInput.requestId),
          }
        return service.pintaPrepare(
          () => inputAuthorization(request, lessonId),
          lessonId,
          blockId,
          command,
          options,
        )
      },
      commit: async (actor, lessonInput, blockInput, commandInput, source, options) => {
        const { lessonId, blockId } = captureIds(lessonInput, blockInput),
          command = {
            ...structuredClone(commandInput),
            requestId: IdentityUuidSchema.parse(commandInput.requestId),
          },
          location = structuredClone(source),
          capturedOptions = {
            ...options,
            copyGeneration: IdentityUuidSchema.parse(options.copyGeneration),
          },
          request = await resolver.resolve(actor)
        return service.pintaCommit(
          () => inputAuthorization(request, lessonId),
          lessonId,
          blockId,
          command,
          location,
          capturedOptions,
        )
      },
    },
  }
  function inputAuthorization(
    request: Parameters<LearningExecutionService['authorizeLesson']>[0],
    lessonId: string,
  ) {
    return input.execution.authorizeLesson(request, lessonId, 'execute')
  }
}
