import type { HostingPolicy } from '../../domain/ports/hosting-policy.port'
import type { OpenedRoom, RoomRuntimeStore } from './room-runtime.store'

export type RightsRecheck =
  | { readonly kind: 'allowed'; readonly accessEnd: Date | null; readonly recheckAt: Date | null }
  | { readonly kind: 'denied' }
  | { readonly kind: 'unavailable' }

/**
 * Reconferência dos direitos de uma sala aberta (Etapa 5.1): pergunta de novo pelo autor e guarda o
 * prazo novo no banco (a retomada em outro processo herda o prazo certo). Indisponível nunca vira
 * permitido; a sala decide o fim pelo prazo que já tem.
 */
export class RoomRightsService {
  constructor(
    private readonly deps: {
      policy: Pick<HostingPolicy, 'authorizeContinuation'>
      store: Pick<RoomRuntimeStore, 'extendAccess'>
      clock: () => Date
    },
  ) {}

  async recheck(opened: OpenedRoom): Promise<RightsRecheck> {
    const now = this.deps.clock()
    let decision: Awaited<ReturnType<HostingPolicy['authorizeContinuation']>>
    try {
      decision = await this.deps.policy.authorizeContinuation({
        origin: opened.origin,
        language: opened.manifest.engine.language,
        now,
      })
    } catch {
      return { kind: 'unavailable' }
    }
    if (!decision.allowed)
      return decision.reason === 'SERVICE_UNAVAILABLE'
        ? { kind: 'unavailable' }
        : { kind: 'denied' }
    // Um "permitido" que já vence agora não prova nada além do prazo atual.
    if (decision.accessEnd !== null && decision.accessEnd.getTime() <= now.getTime())
      return { kind: 'denied' }
    try {
      const saved = await this.deps.store.extendAccess(opened.roomId, opened.generation, decision)
      return saved
        ? { kind: 'allowed', accessEnd: decision.accessEnd, recheckAt: decision.recheckAt }
        : { kind: 'unavailable' }
    } catch {
      return { kind: 'unavailable' }
    }
  }
}
