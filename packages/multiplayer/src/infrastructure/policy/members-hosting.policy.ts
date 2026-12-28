import { isTeamRole } from '@sistemazero/core/identity'
import {
  EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
  HOSTING_DECISIONS_PATH,
  HOSTING_DECISIONS_TOKEN_HEADER,
  type HostingDecisionRequest,
  HostingDecisionResponseSchema,
} from '@sistemazero/core/multiplayer/hosting-decision'
import { type RoomOrigin, roomOriginAuthor } from '@sistemazero/core/multiplayer/room-origin'
import type { MultiplayerActor, SeatSession } from '../../domain/actor'
import type {
  HostingDecision,
  HostingPolicy,
  RoomOpener,
  SeatParticipant,
  SeatPolicyRoom,
} from '../../domain/ports/hosting-policy.port'

/** Prazo da pergunta ao Members: a abertura da sala espera, mas não indefinidamente. */
const MEMBERS_TIMEOUT_MS = 3_000

const unavailable: HostingDecision = { allowed: false, reason: 'SERVICE_UNAVAILABLE' }
const refused: HostingDecision = { allowed: false, reason: 'HOSTING_UNAVAILABLE' }

/**
 * Etapa 5.1: quem abre a sala é decidido pelo Members, com a MESMA regra do editor (Estúdio
 * Completo, faixa e curso da linguagem). Members fora do ar ou resposta estranha é indisponível,
 * nunca liberado. Os lugares seguem a regra de `seats` (a da construção, mais o próprio anfitrião
 * já autorizado) até os convites e as chaves dos pais (5.2 e 5.3).
 */
export class MembersHostingPolicy implements HostingPolicy {
  constructor(
    private readonly deps: {
      membersUrl: URL
      token: string
      seats: Pick<HostingPolicy, 'authorizeSeat'>
      fetch?: typeof fetch
      onUnavailable?: (name: string) => void
    },
  ) {}

  async authorizeRoom(input: {
    actor: MultiplayerActor
    origin: RoomOrigin
    language: 'javascript' | 'python'
    extensions?: readonly string[]
    now: Date
  }): Promise<HostingDecision> {
    // 5.4: o convidado gratuito nunca hospeda (o Members também recusa).
    if (input.actor.session?.kind === 'guest') return refused
    // O projeto salvo é privado de quem o fez: só o próprio perfil autor abre. A sala da publicação
    // (MP-27) também pode ser aberta por outra pessoa do mesmo público (MP-45, 28/12/2026; a fonte
    // já conferiu no Members que o post está visível): quem abre responde com o PRÓPRIO direito de
    // hospedar (a regra do editor, as chaves do responsável e o tempo do dia), nunca com o do autor.
    const author = authorOf(input.origin)
    const self = author.profileId === input.actor.subjectId.toLowerCase()
    // A equipe não abre a sala do jogo de outra pessoa por esta regra: a prévia dela reconfere pela
    // conta de quem abriu, e a sala do jogo de outro autor reconfere pelo autor.
    if (!self && (input.origin.kind !== 'publication' || isTeamRole(input.actor.role)))
      return refused
    if (!input.actor.edge) return refused
    return this.ask(
      {
        purpose: 'host',
        author: self ? author : openerOf(input.actor, author.audience),
        language: input.language,
        edge: input.actor.edge,
        // A regra do editor: quem ainda vai ganhar alguma destas extensões não abre a sala.
        ...(input.extensions ? { extensions: [...input.extensions] } : {}),
      },
      'host',
    )
  }

  async authorizeContinuation(input: {
    readonly teamPreview?: true
    origin: RoomOrigin
    language: 'javascript' | 'python'
    now: Date
    opener?: RoomOpener
  }): Promise<HostingDecision> {
    return this.ask(
      {
        purpose: 'host',
        // MP-45: o lugar de quem abriu a sala do jogo de outro autor reconfere o direito dele.
        author: input.opener
          ? {
              accountId: input.opener.accountId.toLowerCase(),
              profileId: input.opener.profileId.toLowerCase(),
              audience: input.opener.audience,
            }
          : authorOf(input.origin),
        language: input.language,
        edge: null,
        ...(input.teamPreview ? { teamPreview: true as const } : {}),
      },
      'host',
    )
  }

  async authorizeSeat(input: {
    actor: MultiplayerActor
    room: SeatPolicyRoom
    admitted: boolean
    now: Date
  }): Promise<HostingDecision> {
    // Anfitrião e equipe (até a 5.5) entram como antes; quem tem o pedido aprovado por quem
    // hospeda entra com a decisão de participar de agora.
    const direct = await this.deps.seats.authorizeSeat(input)
    if (direct.allowed || !input.admitted) return direct
    return this.authorizeParticipation(input)
  }

  async authorizeParticipationContinuation(input: {
    participant: SeatParticipant
    session: SeatSession | null
    now: Date
  }): Promise<HostingDecision> {
    // O aluno da escola nunca é perguntado ao Members (quem decide é o serviço das escolas, pela
    // `SchoolHostingPolicy`): chegar aqui é engano, e engano nega.
    const { audience } = input.participant
    if (audience === 'school' || input.session?.kind === 'school')
      return { allowed: false, reason: 'SPACE_FORBIDDEN' }
    return this.ask(
      {
        purpose: 'participate',
        participant: {
          accountId: input.participant.accountId.toLowerCase(),
          profileId: input.participant.profileId.toLowerCase(),
          audience,
        },
        edge: null,
        session: input.session,
      },
      'participate',
    )
  }

  async authorizeParticipation(input: {
    actor: MultiplayerActor
    now: Date
  }): Promise<HostingDecision> {
    const { actor } = input
    if (!actor.edge) return { allowed: false, reason: 'SPACE_FORBIDDEN' }
    const kids = actor.edge['x-auth-kids-context'] !== undefined
    // 5.4: o convidado gratuito pergunta como convidado (o Members tem regra própria para ele).
    const guest = actor.session?.kind === 'guest'
    return this.ask(
      {
        purpose: 'participate',
        participant: {
          accountId: actor.accountId.toLowerCase(),
          profileId: actor.subjectId.toLowerCase(),
          audience: guest ? 'guest' : kids ? 'kids' : 'adult',
        },
        edge: actor.edge,
      },
      'participate',
    )
  }

  private async ask(
    body: HostingDecisionRequest,
    purpose: 'host' | 'participate',
  ): Promise<HostingDecision> {
    let response: Response
    try {
      response = await (this.deps.fetch ?? fetch)(
        new URL(HOSTING_DECISIONS_PATH, this.deps.membersUrl),
        {
          method: 'POST',
          cache: 'no-store',
          redirect: 'error',
          headers: {
            'content-type': 'application/json',
            [HOSTING_DECISIONS_TOKEN_HEADER]: this.deps.token,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(MEMBERS_TIMEOUT_MS),
        },
      )
    } catch (error) {
      this.deps.onUnavailable?.(error instanceof Error ? error.name : 'unknown')
      return unavailable
    }
    if (response.status !== 200) {
      this.deps.onUnavailable?.(`status-${response.status}`)
      await response.body?.cancel().catch(() => undefined)
      return unavailable
    }
    let raw: unknown
    try {
      raw = await response.json()
    } catch {
      this.deps.onUnavailable?.('invalid-json')
      return unavailable
    }
    const parsed = HostingDecisionResponseSchema.safeParse(raw)
    if (!parsed.success) {
      this.deps.onUnavailable?.('invalid-response')
      return unavailable
    }
    const decision = parsed.data
    if (!decision.allowed) {
      if (decision.reason === 'guardian')
        return { allowed: false, reason: 'PARENT_PERMISSION_REQUIRED' }
      if (decision.reason === 'daily_limit') return { allowed: false, reason: 'ACCESS_ENDED' }
      if (decision.reason === 'extension_locked')
        return { allowed: false, reason: 'EXTENSION_LOCKED' }
      return purpose === 'host' ? refused : { allowed: false, reason: 'SPACE_FORBIDDEN' }
    }
    return {
      allowed: true,
      policyVersion: decision.policyVersion,
      rightsEpoch: decision.rightsEpoch,
      accessEnd: decision.accessEnd === null ? null : new Date(decision.accessEnd),
      recheckAt: decision.recheckAt === null ? null : new Date(decision.recheckAt),
    }
  }
}

/** Quem abre a sala do jogo de outro autor (MP-45): a própria pessoa, no público da publicação. */
function openerOf(actor: MultiplayerActor, audience: 'kids' | 'adult') {
  return {
    accountId: actor.accountId.toLowerCase(),
    profileId: actor.subjectId.toLowerCase(),
    audience,
  }
}

/** O autor da origem (projeto salvo ou publicação), como a sala o grava. */
function authorOf(origin: RoomOrigin) {
  const author = roomOriginAuthor(origin)
  return { accountId: author.accountId, profileId: author.profileId, audience: author.audience }
}

/**
 * Lugares na 5.1: o anfitrião da sala (já autorizado pela regra de direitos ao abrir) e a equipe,
 * como na construção. Participantes de fora entram com os convites e as chaves dos pais.
 */
export class HostOrTeamSeats implements Pick<HostingPolicy, 'authorizeSeat'> {
  constructor(private readonly team: Pick<HostingPolicy, 'authorizeSeat'>) {}

  async authorizeSeat(input: {
    actor: MultiplayerActor
    room: SeatPolicyRoom
    admitted: boolean
    now: Date
  }): Promise<HostingDecision> {
    // Só o autor entra sem outra pergunta (os direitos dele são os da sala, reconferidos por ela),
    // e quem abriu a sala do jogo de outro autor (MP-45; o lugar dele reconfere o direito próprio).
    // Quem herdou a vez de anfitrião (5.3c) entra como entrou antes: pelo pedido aprovado.
    const self = input.actor.subjectId.toLowerCase()
    if (
      self === roomOriginAuthor(input.room.origin).profileId.toLowerCase() ||
      (input.room.opener != null && self === input.room.opener.profileId.toLowerCase())
    )
      return {
        allowed: true,
        policyVersion: EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
        rightsEpoch: 0,
        accessEnd: null,
        recheckAt: null,
      }
    return this.team.authorizeSeat(input)
  }
}
