import type {
  SchoolLearningScope,
  SchoolLearningScopeRequest,
} from '@sistemazero/core/learning-identity'

/** Auth-owned school principal. Does not grant the lesson, tool or activity. */
export interface SchoolLearningScopeAuthority {
  read(request: SchoolLearningScopeRequest): Promise<SchoolLearningScope>
}
