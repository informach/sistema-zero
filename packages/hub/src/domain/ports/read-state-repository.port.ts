import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
export interface ReadStateRepository {
  /** Marca o canal como visto agora (upsert por userId+channelId). */
  markSeen(
    userId: string,
    channelId: string,
    now: Date,
    context?: HubActorIdentityContext,
  ): Promise<void>
  /** Ãšltima visita do usuÃ¡rio a cada canal (ausente = nunca visto). */
  lastSeen(
    userId: string,
    channelIds: string[],
    context?: HubActorIdentityContext,
  ): Promise<Map<string, Date>>
}
