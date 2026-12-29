import type {
  CohortCapture,
  CohortScope,
  CurrentCohortEvidence,
  CurrentCohortWindow,
} from '../gamification/current-cohort'

export type CohortEligibility = Readonly<{
  target: CohortCapture['candidates'][number]['target']
  financialAccountId: string | null
  state: 'eligible' | 'not_eligible' | 'not_current'
}>
export type QualifiedCohortRead = Readonly<{
  capture: CohortCapture
  participants: readonly CohortEligibility[]
  /** Viewer separado: pode ter matrícula e XP0 sem ocupar posição na população. */
  viewer: Readonly<{ financialAccountId: string | null; eligible: boolean }>
}>
export interface GamificationCohortRepository {
  capture(scope: CohortScope, window: CurrentCohortWindow): Promise<CohortCapture>
  readQualified(evidence: CurrentCohortEvidence): Promise<QualifiedCohortRead>
}
