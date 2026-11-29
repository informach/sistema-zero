import type { ParentControls, ParentControlsPatch } from '@sistemazero/core/parent-controls'

/** O perfil da criança (`userId`) e a conta do responsável que o possui (`accountId`). */
export interface ParentControlsOwner {
  userId: string
  accountId: string
}

/** Chaves dos pais por criança (tabela `parent_controls`). */
export interface ParentControlsRepository {
  /** As chaves gravadas do perfil; `null` = os pais nunca mudaram nada (vale o padrão do core). */
  get(userId: string): Promise<ParentControls | null>
  /**
   * O perfil é da conta? A prova é a admissão do perfil Kids (`kids_journey_earned`, gravada com
   * perfil e conta quando o perfil nasce). Perfil ainda não admitido responde `false`.
   */
  isKidsProfileOf(userId: string, accountId: string): Promise<boolean>
  /**
   * Grava o pedido sobre o que estiver guardado (ou sobre o padrão, na primeira vez) e devolve o
   * resultado. Linha de outra conta não é tocada e volta `null`.
   */
  save(
    owner: ParentControlsOwner,
    patch: ParentControlsPatch,
    updatedBy: string,
    now: Date,
  ): Promise<ParentControls | null>
}
