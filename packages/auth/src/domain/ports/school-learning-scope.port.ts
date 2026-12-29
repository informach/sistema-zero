import type {
  SchoolLearningScope,
  SchoolLearningScopeRequest,
} from '@sistemazero/core/learning-identity'

export interface SchoolLearningScopeRepository {
  read(request: SchoolLearningScopeRequest): Promise<SchoolLearningScope>
}
