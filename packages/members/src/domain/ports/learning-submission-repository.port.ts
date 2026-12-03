import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LearningLessonPublication } from '../learning/lesson-publication'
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
  /** Read-only ACK probe, before validating a new document against the current publication. */
  findReceipt(
    context: LearningStorageContext,
    input: SaveLearningSubmission,
  ): Promise<LearningSubmissionReceipt | null>
  save(
    context: LearningStorageContext,
    input: SaveLearningSubmission,
    publication: LearningLessonPublication,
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
