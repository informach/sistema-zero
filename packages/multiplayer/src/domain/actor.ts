import type { HostingEdgeIdentity } from '@sistemazero/core/multiplayer/hosting-decision'

/**
 * Quem pede, como a borda o identifica. Só o gateway injeta esses dados (`x-auth-*`); o serviço
 * nunca aceita identidade do corpo da requisição. `subjectId` é o perfil que ocupa slots de autor,
 * a vaga de anfitrião e o lugar na sala.
 */
export interface MultiplayerActor {
  readonly subjectId: string
  readonly accountId: string
  readonly role: string
  /** Sessões que não falam por si: perfil de criança dentro da conta, suporte, Kids, computador. */
  readonly delegatedSession: boolean
  /**
   * Os `x-auth-*` de identidade que a borda injetou neste pedido, para a regra de direitos
   * (Members) refazer a decisão do editor. Ausente fora do HTTP da borda.
   */
  readonly edge?: HostingEdgeIdentity
}
