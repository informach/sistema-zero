import type {
  HostingEdgeIdentity,
  HostingSession,
} from '@sistemazero/core/multiplayer/hosting-decision'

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
  /**
   * A sessão própria deste pedido (5.5), que a sala guarda para a reconferência provar no Auth:
   * a regular do adulto ou a de estudo da criança. Ausente em suporte, computador, perfil dentro da
   * conta e prévia da equipe no Kids (sem sessão própria, a reconferência nega).
   */
  readonly session?: HostingSession
}

/**
 * O nome que a família da sala vê: o nome de exibição do perfil que a borda injetou (pode vir
 * URI-encoded), ou um rótulo neutro para o adulto da família. Nunca e-mail ou dado do corpo.
 */
export function actorDisplayLabel(actor: MultiplayerActor): string {
  const raw = actor.edge?.['x-auth-profile-name']
  if (raw) {
    let name = raw
    try {
      name = decodeURIComponent(raw)
    } catch {}
    const clean = name
      .replace(/[\p{Cc}\p{Cf}]/gu, '')
      .trim()
      .slice(0, 60)
    if (clean) return clean
  }
  return 'Adulto da família'
}
