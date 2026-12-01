import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type {
  StudioSubmissionDetail,
  StudioSubmissionState,
} from './studio-submission-repository.port'

/** Content, fingerprint and speech provenance are validated by the server application. */
export interface SaveLearningSubmission {
  id: string
  lessonId: string
  blockId: string
  revision: string
  project: unknown
  message: string | null
  messageSpoken: boolean
  contentFingerprint: string | null
}

export interface LearningSubmissionReceipt {
  state: 'recorded' | 'replayed'
  submittedAt: Date
}

export interface LearningSubmissionRepository {
  save(
    context: LearningStorageContext,
    input: SaveLearningSubmission,
  ): Promise<LearningSubmissionReceipt>
  summarize(
    context: LearningStorageContext,
    lessonId: string,
  ): Promise<Map<string, StudioSubmissionState>>
  find(
    context: LearningStorageContext,
    lessonId: string,
    blockId: string,
  ): Promise<StudioSubmissionDetail | null>
}
