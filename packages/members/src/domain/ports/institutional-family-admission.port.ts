import type { InstitutionalProfileAdmissionCommand } from '@sistemazero/core/profile-admission/institutional-admission'

/**
 * C3: a admissão Kids do perfil que a família assumiu da escola. `null` = pendente (o Auth tenta de
 * novo); conflito e indisponibilidade sobem. Lote FC2: a política da Jornada Kids não conta mais.
 */
export interface InstitutionalFamilyAdmissionStore {
  initialize(
    command: InstitutionalProfileAdmissionCommand,
  ): Promise<{ policyVersion: number } | null>
}
