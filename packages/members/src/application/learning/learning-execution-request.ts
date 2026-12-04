import type {
  AuthorizedLearningLesson,
  LearningExecutionActor,
} from './learning-lesson-authorization'
import type { LearningStorageProvider } from './learning-storage-provider'

/** Backend authorization boundary; importing it must not load the editor's browser runtime. */
export interface LearningExecutionRequest {
  actor: LearningExecutionActor
  storage: LearningStorageProvider
}
export interface LearningLessonExecutionAuthorization {
  authorizeLesson(
    request: LearningExecutionRequest,
    lessonId: string,
    action?: 'read' | 'continue' | 'execute',
    expectedCourseSlug?: string,
  ): Promise<AuthorizedLearningLesson>
}
