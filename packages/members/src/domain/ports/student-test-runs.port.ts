import type {
  StudentTestRunInput,
  StudentTestRunView,
} from '@sistemazero/core/studio/student-test-runs'

import type { LearningCreationContext } from '../creations/learning-creation-context'

export interface StudentTestRunSubject {
  kind: 'learner_profile' | 'adult_account'
  id: string
}

/** O último resultado dos casos de teste por projeto (Arquiteto). */
export interface StudentTestRunsRepository {
  save(context: LearningCreationContext, run: StudentTestRunInput): Promise<void>
  /** Os projetos com algum teste falhando desde `since`, do mais recente (no máximo `limit`). */
  failing(
    context: LearningCreationContext,
    since: Date,
    limit: number,
  ): Promise<StudentTestRunView[]>
  /** O último resultado de um projeto, ou `null`. */
  latest(context: LearningCreationContext, projectId: string): Promise<StudentTestRunView | null>
}
