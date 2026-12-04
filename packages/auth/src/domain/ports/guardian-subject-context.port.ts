import type {
  GuardianSubjectContextFrame,
  GuardianSubjectContextRequest,
} from '@sistemazero/core/guardian-subject-context'
export interface GuardianSubjectContextRepository {
  read(request: GuardianSubjectContextRequest): Promise<GuardianSubjectContextFrame>
}
