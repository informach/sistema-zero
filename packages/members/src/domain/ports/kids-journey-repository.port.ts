import type { FamilyLearnerMaterializationCommand } from '@sistemazero/core/profile-admission'
import type { LearnerMaterializationV2Command } from '@sistemazero/core/profile-admission/materialization-v2'

/** Authenticated account ownership; pedagogical rights belong to the profile. */
export interface KidsJourneyOwner {
  userId: string
  accountId: string | null
}

/**
 * Lote FC2 (07/12/2026): o número que o recibo da admissão leva em `policyVersion`. O contrato do
 * Auth exige um inteiro positivo e a política da Jornada Kids não existe mais: a admissão só grava
 * o registro do perfil. Os recibos V2 já gravados devolvem o número de antes.
 */
export const KIDS_PROFILE_REGISTRY_VERSION = 1

/**
 * O registro dos perfis Kids (a linha da admissão em `kids_journey_earned`). Só o Auth admite; nada
 * aqui decide ferramentas, posto ou acesso a curso (lotes T8, FK e FC1).
 */
export interface KidsJourneyRepository {
  /** Admissão pela conta: grava o registro (vazio) do perfil; `null` = pendente (202). */
  initializeProfile(
    owner: KidsJourneyOwner,
    authCreatedAtUTC6?: string,
  ): Promise<{ version: number } | null>
  initializeLearner(
    command: FamilyLearnerMaterializationCommand,
  ): Promise<{ version: number } | null>
  initializeLearnerV2(
    command: LearnerMaterializationV2Command,
  ): Promise<{ policyVersion: number } | null>
  /** Internal batch identity lookup from the materialized registry; never authorizes a session. */
  listOwners(profileIds: readonly string[]): Promise<readonly KidsJourneyOwner[]>
}
