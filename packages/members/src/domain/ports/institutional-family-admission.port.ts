import type { InstitutionalProfileAdmissionCommand } from '@sistemazero/core/profile-admission/institutional-admission'

/**
 * C3: a admissão Kids do perfil que a família assumiu da escola. `null` enquanto a política Kids
 * está sendo preparada (o Auth tenta de novo); conflito e indisponibilidade sobem.
 */
export interface InstitutionalFamilyAdmissionStore {
  initialize(
    command: InstitutionalProfileAdmissionCommand,
  ): Promise<{ policyVersion: number } | null>
}
