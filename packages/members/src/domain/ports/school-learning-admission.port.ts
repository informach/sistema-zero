import type { SchoolLearningContext } from '../learning/school-learning-context'

export interface SchoolLearningAdmissionReceipt {
  profileId: string
  generationCreatedAt: string
  creationSource: 'canonical' | 'legacy_bound'
}

/** Explicit admission intent, under a real current badge and a current school seat. */
export interface SchoolLearningAdmissionStore {
  initialize(context: SchoolLearningContext): Promise<SchoolLearningAdmissionReceipt>
}
