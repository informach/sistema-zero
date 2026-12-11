import type {
  StudentTestRunInput,
  StudentTestRunView,
} from '@sistemazero/core/studio/student-test-runs'

export interface StudentTestRunSubject {
  kind: 'learner_profile' | 'adult_account'
  id: string
}

/** O último resultado dos casos de teste por projeto (Arquiteto). */
export interface StudentTestRunsRepository {
  save(subject: StudentTestRunSubject, run: StudentTestRunInput, at: Date): Promise<void>
  /** Os projetos com algum teste falhando desde `since`, do mais recente (no máximo `limit`). */
  failing(subject: StudentTestRunSubject, since: Date, limit: number): Promise<StudentTestRunView[]>
  /** O último resultado de um projeto, ou `null`. */
  latest(subject: StudentTestRunSubject, projectId: string): Promise<StudentTestRunView | null>
}
