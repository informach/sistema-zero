import { EDITOR_RIGHTS_HOSTING_POLICY_VERSION } from '@sistemazero/core/multiplayer/hosting-decision'
import { roomOriginAuthor } from '@sistemazero/core/multiplayer/room-origin'
import { type SchoolRoomScope, schoolRoomAdmits } from '@sistemazero/core/multiplayer/school-rooms'
import type { MultiplayerActor, SeatSession } from '../../domain/actor'
import type {
  HostingDecision,
  HostingPolicy,
  RoomOpener,
  SeatParticipant,
  SeatPolicyRoom,
} from '../../domain/ports/hosting-policy.port'
import {
  type SchoolPlay,
  SchoolPlayUnavailable,
  type SchoolStandingProof,
} from '../../domain/ports/school-play.port'

/** A prova da turma vale no máximo isto (como a da criança): sem reconferir, o lugar acaba. */
export const SCHOOL_PROOF_TTL_MS = 15 * 60_000
/** A reconferência do aluno da escola: a matrícula, o combinado e a sessão do crachá. */
export const SCHOOL_RECHECK_INTERVAL_MS = 5 * 60_000

const refused = (reason: Extract<HostingDecision, { allowed: false }>['reason']) =>
  ({ allowed: false, reason }) as const

/**
 * Multiplayer na escola (23/12/2026, contrato `@sistemazero/core/multiplayer/school-rooms`): a regra
 * de quem joga na escola, por cima da regra da família (`base`). Nenhum caminho do aluno da escola
 * chega à regra da família (o Members nunca decide pelo crachá), e nenhum caminho da família entra
 * na sala da turma.
 *
 * - **Entrada:** a sala da turma só recebe o aluno na sessão do crachá cuja turma de agora (o
 *   serviço das escolas: matrícula ATIVA, o combinado ligado e a sessão aberta) é a MESMA da sala,
 *   na MESMA escola (`schoolRoomAdmits`), e só o autor ou quem teve o pedido aprovado. O aluno da
 *   escola nunca entra na sala da família.
 * - **Prazo:** o lugar vale até o fim do tempo do tablet (`sessionEndsAt`) e no máximo 15 min sem
 *   reconferir; a reconferência é a cada 5 min. A sala da turma reconfere pelo autor COM a sessão
 *   que ele guardou no lugar: o tempo do tablet dele acabando fecha a sala (como o tempo do dia da
 *   criança na família).
 * - **Abrir sala:** o aluno da escola abre só com a cópia selada do rascunho do bloco do Estúdio
 *   da aula (`school-lesson-draft`, aprovado em 23/12/2026), que é dele (perfil e escola da sessão
 *   do crachá) e da turma de agora dele (matrícula ativa, combinado ligado e sessão aberta). A sala
 *   nasce com essa turma. O projeto de casa e a publicação nunca abrem sala na escola, e o rascunho da aula
 *   nunca abre sala fora dela.
 * - Serviço das escolas fora (ou sem a configuração): indisponível, nunca liberado.
 */
export class SchoolHostingPolicy implements HostingPolicy {
  constructor(
    private readonly deps: {
      base: HostingPolicy
      /** Sem ela (sem `MP_INSTITUTIONS_URL` e `MP_SCHOOL_TOKEN`), o aluno da escola não joga. */
      school?: SchoolPlay
    },
  ) {}

  async authorizeRoom(input: {
    actor: MultiplayerActor
    origin: SeatPolicyRoom['origin']
    language: 'javascript' | 'python'
    extensions?: readonly string[]
    now: Date
    schoolStanding?: SchoolStandingProof
  }): Promise<HostingDecision> {
    const { actor, origin } = input
    if (!actor.school) {
      // O rascunho da aula da escola só abre a sala da turma, pela sessão do crachá.
      if (origin.kind === 'school-lesson-draft') return refused('HOSTING_UNAVAILABLE')
      return this.deps.base.authorizeRoom(input)
    }
    // O projeto salvo na conta e a publicação não são da escola.
    if (
      origin.kind !== 'school-lesson-draft' ||
      origin.profileId !== actor.subjectId.toLowerCase() ||
      origin.institutionId !== actor.school.institutionId
    )
      return refused('HOSTING_UNAVAILABLE')
    // A sala nasce com a turma da cópia, que tem de ser a turma de agora do aluno (quem é dela
    // entra; o resto, não). A resposta que a fonte da cópia obteve nesta abertura vale se for da
    // MESMA escola, aluno e sessão; senão, pergunta de novo.
    const who = { institutionId: actor.school.institutionId, profileId: actor.subjectId }
    const room = { institutionId: origin.institutionId, classId: origin.classId }
    const proof = input.schoolStanding
    if (
      proof &&
      proof.institutionId === actor.school.institutionId.toLowerCase() &&
      proof.profileId === actor.subjectId.toLowerCase() &&
      proof.sessionId === actor.school.sessionId.toLowerCase()
    )
      return this.decide(who, proof.standing, room, input.now)
    return this.standing(who, actor.school.sessionId, room, input.now)
  }

  async authorizeContinuation(input: {
    readonly teamPreview?: true
    origin: SeatPolicyRoom['origin']
    language: 'javascript' | 'python'
    now: Date
    school?: { scope: SchoolRoomScope; authorSession: SeatSession | null }
    opener?: RoomOpener
  }): Promise<HostingDecision> {
    if (!input.school) return this.deps.base.authorizeContinuation(input)
    const author = roomOriginAuthor(input.origin).profileId
    const session = input.school.authorSession
    // A sala da turma sem a sessão do crachá do autor: não há como provar o tempo do tablet.
    if (session?.kind !== 'school') return refused('ACCESS_ENDED')
    return this.standing(
      { institutionId: input.school.scope.institutionId, profileId: author },
      session.sessionId,
      input.school.scope,
      input.now,
    )
  }

  async authorizeSeat(input: {
    actor: MultiplayerActor
    room: SeatPolicyRoom
    admitted: boolean
    now: Date
  }): Promise<HostingDecision> {
    const { actor, room } = input
    const school = room.school ?? null
    if (school === null) {
      // O aluno da escola nunca entra na sala da família.
      if (actor.school) return refused('SPACE_FORBIDDEN')
      return this.deps.base.authorizeSeat(input)
    }
    // A sala da turma: só o aluno na sessão do crachá, e só o autor ou quem teve o pedido aprovado.
    if (!actor.school) return refused('SPACE_FORBIDDEN')
    const author = roomOriginAuthor(room.origin).profileId === actor.subjectId.toLowerCase()
    if (!author && !input.admitted) return refused('SPACE_FORBIDDEN')
    return this.standing(
      { institutionId: actor.school.institutionId, profileId: actor.subjectId },
      actor.school.sessionId,
      school,
      input.now,
    )
  }

  async authorizeParticipation(input: {
    actor: MultiplayerActor
    now: Date
  }): Promise<HostingDecision> {
    // O aluno da escola pede só pela turma (sem convite nem link): esse caminho é o do convite.
    if (input.actor.school) return refused('SPACE_FORBIDDEN')
    return this.deps.base.authorizeParticipation(input)
  }

  async authorizeParticipationContinuation(input: {
    participant: SeatParticipant
    session: SeatSession | null
    now: Date
    school?: SchoolRoomScope | null
  }): Promise<HostingDecision> {
    const school = input.school ?? null
    const pupil = input.participant.audience === 'school' || input.session?.kind === 'school'
    if (school === null) {
      if (pupil) return refused('SPACE_FORBIDDEN')
      return this.deps.base.authorizeParticipationContinuation(input)
    }
    if (!pupil || input.session?.kind !== 'school') return refused('SPACE_FORBIDDEN')
    return this.standing(
      { institutionId: school.institutionId, profileId: input.participant.profileId },
      input.session.sessionId,
      school,
      input.now,
    )
  }

  /**
   * A turma de agora do aluno da sessão do crachá (para a lista da turma e o pedido de entrada),
   * com o motivo quando ele não joga agora.
   */
  async pupil(
    actor: MultiplayerActor,
  ): Promise<
    | { ok: true; scope: SchoolRoomScope; className: string; label: string }
    | { ok: false; reason: 'not_school' | 'not_enrolled' | 'switched_off' | 'session_ended' }
  > {
    if (!actor.school) return { ok: false, reason: 'not_school' }
    const play = this.deps.school
    if (!play) throw new SchoolPlayUnavailable('not-configured')
    const standing = await play.standing({
      institutionId: actor.school.institutionId,
      profileId: actor.subjectId.toLowerCase(),
      sessionId: actor.school.sessionId,
    })
    if (!standing.allowed) return { ok: false, reason: standing.reason }
    return {
      ok: true,
      scope: { institutionId: actor.school.institutionId, classId: standing.classId },
      className: standing.className,
      label: standing.label,
    }
  }

  /** A turma de agora de quem pede e o prazo do lugar. `room` é a turma da sala (só a mesma entra). */
  private async standing(
    who: { institutionId: string; profileId: string },
    sessionId: string,
    room: SchoolRoomScope,
    now: Date,
  ): Promise<HostingDecision> {
    const play = this.deps.school
    if (!play) return refused('SERVICE_UNAVAILABLE')
    let standing: Awaited<ReturnType<SchoolPlay['standing']>>
    try {
      standing = await play.standing({
        institutionId: who.institutionId.toLowerCase(),
        profileId: who.profileId.toLowerCase(),
        sessionId: sessionId.toLowerCase(),
      })
    } catch (error) {
      if (error instanceof SchoolPlayUnavailable) return refused('SERVICE_UNAVAILABLE')
      throw error
    }
    return this.decide(who, standing, room, now)
  }

  /** A decisão sobre uma resposta do serviço das escolas: a turma da sala e o tempo do tablet. */
  private decide(
    who: { institutionId: string; profileId: string },
    standing: Awaited<ReturnType<SchoolPlay['standing']>>,
    room: SchoolRoomScope,
    now: Date,
  ): HostingDecision {
    if (!standing.allowed)
      return refused(standing.reason === 'session_ended' ? 'ACCESS_ENDED' : 'SPACE_FORBIDDEN')
    const mine = { institutionId: who.institutionId.toLowerCase(), classId: standing.classId }
    if (!schoolRoomAdmits(room, mine)) return refused('SPACE_FORBIDDEN')
    const ends = Date.parse(standing.sessionEndsAt)
    const at = now.getTime()
    if (!(ends > at)) return refused('ACCESS_ENDED')
    return {
      allowed: true,
      policyVersion: EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
      rightsEpoch: 0,
      accessEnd: new Date(Math.min(at + SCHOOL_PROOF_TTL_MS, ends)),
      recheckAt: new Date(Math.min(at + SCHOOL_RECHECK_INTERVAL_MS, ends)),
      school: { ...mine, label: standing.label },
    }
  }
}
