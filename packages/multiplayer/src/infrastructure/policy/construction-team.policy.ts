import { TEAM_ROLES } from '@sistemazero/core/identity'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { MultiplayerActor } from '../../domain/actor'
import type {
  HostingDecision,
  HostingPolicy,
  SeatPolicyRoom,
} from '../../domain/ports/hosting-policy.port'

/** Versão desta regra gravada em cada sala; os direitos de verdade terão versões próprias. */
export const CONSTRUCTION_POLICY_VERSION = 1

const TEAM = new Set<string>(TEAM_ROLES)

function decide(actor: MultiplayerActor): HostingDecision {
  // A mesma regra do laboratório do editor: só a equipe, falando por si mesma.
  if (actor.delegatedSession || !TEAM.has(actor.role))
    return { allowed: false, reason: 'HOSTING_UNAVAILABLE' }
  return {
    allowed: true,
    policyVersion: CONSTRUCTION_POLICY_VERSION,
    rightsEpoch: 0,
    accessEnd: null,
    recheckAt: null,
  }
}

/**
 * Regra da construção (decisão de 07/12/2026): enquanto o Multiplayer não chega às crianças, só
 * a equipe abre e entra em salas, como no laboratório do editor. Os direitos da Família, da Escola
 * e dos convidados substituem esta implementação na mesma porta `HostingPolicy`.
 */
export class ConstructionTeamPolicy implements HostingPolicy {
  async authorizeRoom(input: {
    actor: MultiplayerActor
    origin?: RoomOrigin
    now?: Date
  }): Promise<HostingDecision> {
    // O rascunho da aula da escola só abre pela regra da escola (a sessão do crachá).
    if (input.origin?.kind === 'school-lesson-draft')
      return { allowed: false, reason: 'HOSTING_UNAVAILABLE' }
    // O projeto salvo é privado de quem o fez: só o próprio autor (perfil) abre a sala dele.
    if (
      input.origin?.kind === 'saved-project' &&
      input.origin.profileId !== input.actor.subjectId.toLowerCase()
    )
      return { allowed: false, reason: 'HOSTING_UNAVAILABLE' }
    return decide(input.actor)
  }
  /** A regra da construção não tem prazo (`accessEnd` nulo): a sala nunca pergunta de novo. */
  async authorizeContinuation(): Promise<HostingDecision> {
    return {
      allowed: true,
      policyVersion: CONSTRUCTION_POLICY_VERSION,
      rightsEpoch: 0,
      accessEnd: null,
      recheckAt: null,
    }
  }

  async authorizeParticipation(input: { actor: MultiplayerActor; now?: Date }) {
    const decision = decide(input.actor)
    return decision.allowed
      ? decision
      : { allowed: false as const, reason: 'SPACE_FORBIDDEN' as const }
  }

  /** A construção não tem chave dos pais nem prazo de participação. */
  async authorizeParticipationContinuation(): Promise<HostingDecision> {
    return {
      allowed: true,
      policyVersion: CONSTRUCTION_POLICY_VERSION,
      rightsEpoch: 0,
      accessEnd: null,
      recheckAt: null,
    }
  }

  async authorizeSeat(input: {
    actor: MultiplayerActor
    room?: SeatPolicyRoom
    now?: Date
  }): Promise<HostingDecision> {
    const decision = decide(input.actor)
    return decision.allowed ? decision : { allowed: false, reason: 'SPACE_FORBIDDEN' }
  }
}
