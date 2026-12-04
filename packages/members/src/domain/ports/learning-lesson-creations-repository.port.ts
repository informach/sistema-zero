import type {
  LessonCreationIntentView,
  LessonCreationProof,
  LessonCreationRequest,
  LessonCreationTool,
} from '@sistemazero/core/creations/lesson-creation-intent'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { CreationRecord } from '../creations/creation'
import type { AuthorizedLessonCreationContext } from '../creations/lesson-creation-context'
import type {
  CreationCommitResult,
  CreationDeleteResult,
  CreationListCursor,
  CreationListPage,
  CreationUploadReservation,
  CreationUsage,
} from './creations-repository.port'

/** Context supplies subject/generation/tool/block; no alternate owner or FREE admission. */
export interface LearningLessonCreationsRepository {
  list(
    context: AuthorizedLessonCreationContext,
    query: { limit: number; cursor?: CreationListCursor },
  ): Promise<CreationListPage>
  get(context: AuthorizedLessonCreationContext): Promise<CreationRecord | null>
  usage(context: AuthorizedLessonCreationContext): Promise<CreationUsage>
  reserve(
    context: AuthorizedLessonCreationContext,
    request: LessonCreationRequest,
  ): Promise<{ reservation: CreationUploadReservation; intent: LessonCreationIntentView | null }>
  intent(
    context: AuthorizedLessonCreationContext,
    input: { operationId: string },
  ): Promise<LessonCreationIntentView>
  confirm(
    context: AuthorizedLessonCreationContext,
    proof: LessonCreationProof,
  ): Promise<{
    result: CreationCommitResult
    intent: LessonCreationIntentView | null
    retirement: LessonCreationRetirementEffect | null
  }>
  remove(
    context: AuthorizedLessonCreationContext,
    input: { baseRevision: number; maxFormatVersion: number },
  ): Promise<{ result: CreationDeleteResult; retirement: LessonCreationRetirementEffect | null }>
}

/** Durable queue effect only. The existing retirement worker will consume this after joint integration. */
export interface LessonCreationRetirementEffect {
  readonly source: 'lesson_creation_objects_v1'
  readonly identity: LearningStorageIdentity
  readonly generationCreatedAt: string
  readonly tool: LessonCreationTool
  readonly blockId: string
}
