import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
import type { ContentMutationScope } from './thread-repository.port'

export type ReactionTarget = 'thread' | 'comment'

/** Resumo agregado de um emoji num alvo (p/ exibiÃ§Ã£o). */
export interface ReactionSummaryItem {
  emoji: string
  count: number
  /** O usuÃ¡rio atual reagiu com este emoji? */
  reactedByMe: boolean
}

export interface ReactionRepository {
  /** Idempotente (ON CONFLICT DO NOTHING na unicidade target+user+emoji). */
  add(
    target: ReactionTarget,
    targetId: string,
    userId: string,
    emoji: string,
    now: Date,
    scope?: ContentMutationScope,
    context?: HubActorIdentityContext,
  ): Promise<void>
  /** `false` se nÃ£o havia a reaÃ§Ã£o. */
  remove(
    target: ReactionTarget,
    targetId: string,
    userId: string,
    emoji: string,
    scope?: ContentMutationScope,
    context?: HubActorIdentityContext,
  ): Promise<boolean>
  /**
   * Agrega as reaÃ§Ãµes de um conjunto de alvos numa sÃ³ query (GROUP BY) â€” evita
   * N+1 ao montar uma pÃ¡gina de tÃ³picos/comentÃ¡rios. `reactedByMe` Ã© por `userId`.
   */
  summarize(
    target: ReactionTarget,
    targetIds: string[],
    userId: string,
    context?: HubActorIdentityContext,
  ): Promise<Map<string, ReactionSummaryItem[]>>
}
