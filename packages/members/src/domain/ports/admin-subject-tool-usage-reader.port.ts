import type { SubjectToolUsage } from '@sistemazero/core/learning-identity/tool-usage'
import type { AdminLearningInspectionFrame } from '../learning/admin-learning-inspection'
export type LocalSubjectToolUsage = Pick<
  SubjectToolUsage,
  'pensa' | 'pinta' | 'estudio' | 'molda'
> & {
  states: Pick<SubjectToolUsage['states'], 'pensa' | 'pinta' | 'estudio' | 'molda'>
}
export interface AdminSubjectToolUsageReader {
  read(frame: AdminLearningInspectionFrame): Promise<LocalSubjectToolUsage>
}
