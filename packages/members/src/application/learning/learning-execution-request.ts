import type {
  SchoolLearningScopeRequest,
  SchoolLearningStorageContext,
} from '@sistemazero/core/learning-identity'
import type { SchoolLearningContext } from '../../domain/learning/school-learning-context'
import type {
  AuthorizedLearningLesson,
  LearningExecutionActor,
} from './learning-lesson-authorization'
import type { LearningStorageProvider } from './learning-storage-provider'

/** A badge authenticates the learner directly. There is no account or parental session. */
export interface SchoolLearningExecutionRequest {
  actor: {
    kind: 'school_student'
    userId: string
    accountId: null
    privileged: false
    school: SchoolLearningScopeRequest
    regularSessionId?: never
  }
  storage: { resolve(): Promise<SchoolLearningStorageContext> }
  source: { resolve(): Promise<SchoolLearningContext> }
}
export type NativeLearningExecutionRequest =
  | LearningExecutionRequest
  | SchoolLearningExecutionRequest
export function isSchoolLearningExecutionRequest(
  request: NativeLearningExecutionRequest,
): request is SchoolLearningExecutionRequest {
  return 'kind' in request.actor && request.actor.kind === 'school_student'
}

/** Backend authorization boundary; importing it must not load the editor's browser runtime. */
export interface LearningExecutionRequest {
  actor: LearningExecutionActor
  storage: LearningStorageProvider
}
export interface LearningLessonExecutionAuthorization {
  authorizeLesson(
    request: NativeLearningExecutionRequest,
    lessonId: string,
    action?: 'read' | 'continue' | 'execute',
    expectedCourseSlug?: string,
  ): Promise<AuthorizedLearningLesson>
}
