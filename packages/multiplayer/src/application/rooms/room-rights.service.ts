import type { MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import type { HostingPolicy } from '../../domain/ports/hosting-policy.port'
import type { OpenedRoom, RoomRuntimeStore } from './room-runtime.store'

/** A reconferência de um lugar: `exempt` quando a pessoa não entrou por pedido (anfitrião, equipe). */
export type SeatRightsRecheck =
  | { readonly kind: 'exempt' }
  | { readonly kind: 'allowed'; readonly accessEnd: Date | null; readonly recheckAt: Date | null }
  | { readonly kind: 'denied'; readonly code: MultiplayerErrorCode }
  | { readonly kind: 'unavailable' }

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
      policy: Pick<HostingPolicy, 'authorizeContinuation' | 'authorizeParticipationContinuation'>
      store: Pick<RoomRuntimeStore, 'extendAccess'>
      /** Quem entrou por pedido aprovado (5.3c). Sem ele, nenhum lugar é reconferido. */
      participants?: {
        approvedParticipant(
          roomId: string,
          profileId: string,
        ): Promise<{ accountId: string; profileId: string; audience: 'kids' | 'adult' } | null>
      }
      clock: () => Date
    },
  ) {}

  /** Pergunta de novo pela pessoa de um lugar (5.3c). Indisponível nunca vira permitido. */
  async recheckSeat(opened: OpenedRoom, profileId: string): Promise<SeatRightsRecheck> {
    if (!this.deps.participants) return { kind: 'exempt' }
    let participant: Awaited<
      ReturnType<NonNullable<typeof this.deps.participants>['approvedParticipant']>
    >
    try {
      participant = await this.deps.participants.approvedParticipant(opened.roomId, profileId)
    } catch {
      return { kind: 'unavailable' }
    }
    if (!participant || participant.profileId === opened.hostProfileId) return { kind: 'exempt' }
    const now = this.deps.clock()
    let decision: Awaited<ReturnType<HostingPolicy['authorizeParticipationContinuation']>>
    try {
      decision = await this.deps.policy.authorizeParticipationContinuation({ participant, now })
    } catch {
      return { kind: 'unavailable' }
    }
    if (!decision.allowed)
      return decision.reason === 'SERVICE_UNAVAILABLE'
        ? { kind: 'unavailable' }
        : { kind: 'denied', code: decision.reason }
    if (decision.accessEnd !== null && decision.accessEnd.getTime() <= now.getTime())
      return { kind: 'denied', code: 'ACCESS_ENDED' }
    return { kind: 'allowed', accessEnd: decision.accessEnd, recheckAt: decision.recheckAt }
  }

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
