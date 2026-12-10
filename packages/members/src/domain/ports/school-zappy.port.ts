import type { SchoolClassSessionStatusView } from '@sistemazero/core/institutions'

/**
 * E6: o estado da turma do perfil numa escola (a regra do Zappy). `'none'` = o perfil não está
 * numa turma dessa escola; `null` = não deu para ler (indisponível, nunca liberado).
 */
export interface SchoolClassSessionSource {
  status(
    institutionId: string,
    profileId: string,
  ): Promise<SchoolClassSessionStatusView | 'none' | null>
}
