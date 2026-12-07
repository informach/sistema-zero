import type { AdultCourseMilestone, AdultJourneyPolicy } from '@sistemazero/core/journey'

export interface AdultJourneyPolicyRecord {
  version: number
  policy: AdultJourneyPolicy
}
/**
 * Lote FA (07/12/2026): a Jornada adulta é histórico. Lote FK: com as Maestrias fora, sobra a
 * leitura da marcação de currículo dos cursos (`AdultJourneyService.courseCurriculum`, sai no FC).
 * Nenhuma leitura grava nas tabelas da Jornada adulta.
 */
export interface AdultJourneyRepository {
  getPolicy(): Promise<AdultJourneyPolicyRecord | null>
  listMilestones(userId: string): Promise<AdultCourseMilestone[]>
}
