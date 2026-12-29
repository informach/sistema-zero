import type { MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import { TEAM_PREVIEW_HOSTING_POLICY_VERSION } from '@sistemazero/core/multiplayer/hosting-decision'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import type { HostingPolicy } from '../../domain/ports/hosting-policy.port'
import type {
  PublicationVisibility,
  PublicationVisibilityVerdict,
} from '../../domain/ports/publication-visibility.port'
import type { InvitationService } from '../invitations/invitation.service'
import type { OpenedRoom, RoomRuntimeStore } from './room-runtime.store'

/** A reconferência de um lugar: `exempt` quando a pessoa não entrou por pedido (anfitrião, equipe). */
export type SeatRightsRecheck =
  | { readonly kind: 'exempt' }
  | { readonly kind: 'allowed'; readonly accessEnd: Date | null; readonly recheckAt: Date | null }
  | { readonly kind: 'denied'; readonly code: MultiplayerErrorCode }
  | { readonly kind: 'unavailable' }

/** Por que a sala perdeu o direito: o do autor acabou, ou a publicação da sala saiu do ar (MP-25). */
export type RightsDenial = Extract<RoomCloseReason, 'access-ended' | 'publication-withdrawn'>

export type RightsRecheck =
  | { readonly kind: 'allowed'; readonly accessEnd: Date | null; readonly recheckAt: Date | null }
  | { readonly kind: 'denied'; readonly reason: RightsDenial }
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
      /**
       * Quem entrou por pedido aprovado (5.3c) e a sessão que cada lugar guardou. Sem ele, nenhum
       * lugar é reconferido (e a sala da turma, sem a sessão do autor, não se prova).
       */
      participants?: Pick<InvitationService, 'seatStanding'> &
        Partial<Pick<InvitationService, 'seatSession'>>
      /**
       * MP-25: a publicação da sala continua no ar? Sem a fonte (prévia da equipe nos testes, ou o
       * Members não configurado), a sala da publicação não é fechada por retirada.
       */
      publications?: PublicationVisibility
      clock: () => Date
    },
  ) {}

  /**
   * MP-25: a sala da publicação confere se o post continua no ar (aviso de retirada ou a
   * reconferência de sempre). Outras origens não têm publicação: sempre `visible`.
   */
  async publication(opened: OpenedRoom): Promise<PublicationVisibilityVerdict> {
    if (opened.origin.kind !== 'publication' || !this.deps.publications) return 'visible'
    try {
      return await this.deps.publications.visibility(opened.origin.binding)
    } catch {
      return 'unavailable'
    }
  }

  /** Pergunta de novo pela pessoa de um lugar (5.3c). Indisponível nunca vira permitido. */
  async recheckSeat(opened: OpenedRoom, profileId: string): Promise<SeatRightsRecheck> {
    if (!this.deps.participants) return { kind: 'exempt' }
    let standing: Awaited<ReturnType<InvitationService['seatStanding']>>
    try {
      standing = await this.deps.participants.seatStanding(opened.roomId, profileId)
    } catch {
      return { kind: 'unavailable' }
    }
    // Expulsa desta sala: sai mesmo que o aviso da expulsão não tenha chegado à sala.
    if (standing.state === 'removed') return { kind: 'denied', code: 'SPACE_FORBIDDEN' }
    const now = this.deps.clock()
    let decision: Awaited<ReturnType<HostingPolicy['authorizeParticipationContinuation']>>
    // MP-45: quem abriu a sala do jogo de outro autor responde pelo PRÓPRIO direito de hospedar
    // (a regra do editor, a chave "abrir salas" do responsável e o tempo do dia), sem sessão viva,
    // como o autor responde pela sala. Negado tira só essa pessoa (a vez de anfitrião passa).
    const opener = opened.opener ?? null
    if (opener && profileId.toLowerCase() === opener.profileId.toLowerCase()) {
      try {
        decision = await this.deps.policy.authorizeContinuation({
          origin: opened.origin,
          language: opened.manifest.engine.language,
          now,
          opener,
        })
      } catch {
        return { kind: 'unavailable' }
      }
    } else {
      // O autor responde pelos direitos da sala; quem herdou a vez de anfitrião segue conferido.
      if (standing.state === 'exempt' || profileId.toLowerCase() === opened.authorProfileId)
        return { kind: 'exempt' }
      const { participant, session } = standing
      try {
        decision = await this.deps.policy.authorizeParticipationContinuation({
          participant,
          session,
          now,
          school: opened.school ?? null,
        })
      } catch {
        return { kind: 'unavailable' }
      }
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
    // A publicação retirada fecha a sala, pelo motivo próprio, antes da regra do autor.
    if ((await this.publication(opened)) === 'hidden')
      return { kind: 'denied', reason: 'publication-withdrawn' }
    const now = this.deps.clock()
    let decision: Awaited<ReturnType<HostingPolicy['authorizeContinuation']>>
    try {
      // A sala da turma pergunta pelo autor com a sessão do crachá que ele guardou no lugar.
      const school = opened.school
        ? {
            scope: opened.school,
            authorSession:
              (await this.deps.participants?.seatSession?.(
                opened.roomId,
                opened.authorProfileId,
              )) ?? null,
          }
        : undefined
      decision = await this.deps.policy.authorizeContinuation({
        origin: opened.origin,
        language: opened.manifest.engine.language,
        now,
        ...(school ? { school } : opened.teamPreview ? { teamPreview: true } : {}),
      })
    } catch {
      return { kind: 'unavailable' }
    }
    if (!decision.allowed)
      return decision.reason === 'SERVICE_UNAVAILABLE'
        ? { kind: 'unavailable' }
        : { kind: 'denied', reason: 'access-ended' }
    // A renovação não pode converter uma prévia em sala comum ou promover uma sala comum.
    if ((decision.policyVersion === TEAM_PREVIEW_HOSTING_POLICY_VERSION) !== !!opened.teamPreview)
      return { kind: 'denied', reason: 'access-ended' }
    // Um "permitido" que já vence agora não prova nada além do prazo atual.
    if (decision.accessEnd !== null && decision.accessEnd.getTime() <= now.getTime())
      return { kind: 'denied', reason: 'access-ended' }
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
