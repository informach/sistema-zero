import type {
  AdultCourseMilestone,
  AdultCreatorCapability,
  AdultJourneyPolicy,
} from '@sistemazero/core/journey'

export interface AdultJourneyPolicyRecord {
  version: number
  policy: AdultJourneyPolicy
}
/**
 * Lote FA (07/12/2026): a Jornada adulta é histórico. Só leitura: o contexto das Maestrias do adulto
 * (`AdultJourneyService.masteryContext`) até elas saírem. Nenhuma leitura grava mais nas tabelas da
 * Jornada adulta.
 */
export interface AdultJourneyRepository {
  getPolicy(): Promise<AdultJourneyPolicyRecord | null>
  listMilestones(userId: string): Promise<AdultCourseMilestone[]>
  listGranted(userId: string): Promise<AdultCreatorCapability[]>
  listCourseGrants(userId: string): Promise<string[]>
  /** O piso gravado (a posição mais alta já alcançada); `null` sem registro. */
  getReached(userId: string): Promise<number | null>
}
