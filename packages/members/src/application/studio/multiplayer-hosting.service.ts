import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
  type HostingAuthor,
  type HostingDecisionRequest,
  HostingDecisionRequestSchema,
  type HostingDecisionResponse,
  type HostingEdgeIdentity,
  type HostingParticipant,
  type HostingSession,
  TEAM_PREVIEW_HOSTING_POLICY_VERSION,
} from '@sistemazero/core/multiplayer/hosting-decision'
import type { SubjectStandingRequest } from '@sistemazero/core/multiplayer/subject-standing'
import type { ParentControls } from '@sistemazero/core/parent-controls'
import { extensionsStillToEarn } from '@sistemazero/studio/earned-extensions'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { FreeStudioAccessService, FreeStudioActor } from './free-studio-access.service'

type Edge = Record<string, string | undefined>
type Denial = Extract<HostingDecisionResponse, { allowed: false }>['reason']

/** Teto entre reconferências de uma sala aberta (revogação, reembolso). */
export const HOSTING_RECHECK_INTERVAL_MS = 60 * 60_000
/**
 * Teto na criança (Etapa 5.2): desligar uma chave dos pais ou chegar ao limite do dia vale em no
 * máximo este tempo. A 5.5 torna o efeito imediato, com o aviso do Members ao Multiplayer.
 */
export const CHILD_RECHECK_INTERVAL_MS = 5 * 60_000
/**
 * Na criança, o direito confirmado vale no máximo isto (três reconferências): com o Members fora do
 * ar, a sala dela acaba sozinha e a chave dos pais e o limite do dia nunca ficam sem prazo.
 */
export const CHILD_PROOF_TTL_MS = 3 * CHILD_RECHECK_INTERVAL_MS
/**
 * Uma negação isolada do Auth na reconferência é perguntada de novo depois disto: a renovação da
 * sessão tem um instante em que o refresh antigo já foi usado e o novo ainda não existe.
 */
export const CONFIRM_DENIAL_MS = 500

const deny = (reason: Denial): HostingDecisionResponse => ({ allowed: false, reason })

/**
 * Multiplayer (Etapas 5.1 e 5.2). Hospedar: o autor abre a sala do próprio jogo enquanto a regra do
 * EDITOR o deixa criar no Estúdio Completo (produto, faixa e curso da linguagem), sem mudar
 * matrícula antiga nem virar compra à parte. Participar: ocupar lugar na sala de outra pessoa não
 * pede licença. Na criança, as duas pedem a chave dos pais correspondente e o limite do dia.
 * Escola, computador e suporte ficam de fora até as etapas próprias.
 */
export class MultiplayerHostingService {
  constructor(
    private readonly deps: {
      freeStudio: Pick<FreeStudioAccessService, 'executeWithWindow'>
      /** As chaves dos pais da criança (sem linha guardada: o padrão, com o Multiplayer desligado). */
      parentControls: { forChild(profileId: string): Promise<ParentControls> }
      /** O limite do dia já chegou (o mesmo tempo contado na área da criança). */
      usage: {
        today(actor: { userId: string; accountId: string; counted: boolean }): Promise<{
          blocked: boolean
          /** Segundos que faltam hoje; `null` = sem limite. */
          remainingSeconds: number | null
        }>
      }
      clock: () => Date
      /**
       * Prova da sessão: `resolveStudioFreeActor` da borda HTTP (a mesma do editor), injetada para
       * a aplicação não importar a interface.
       */
      resolveEdgeActor: (edge: Edge, audience: 'kids' | 'adult') => FreeStudioActor
      /**
       * Prova, no Auth, da sessão que o lugar guardou (5.5): `true` ainda vale; `false` deixou de
       * valer (saiu da conta, conta suspensa ou excluída, guarda ou aparelho retirados). Erro: o
       * Auth não respondeu, e a sala segue até o prazo que já tem.
       */
      sessions: {
        regular(input: { accountId: string; sessionId: string }): Promise<boolean>
        study(input: { accountId: string; profileId: string; sessionId: string }): Promise<boolean>
        /** 5.4: a sessão do convidado gratuito (não venceu, não foi revogada, convidado vivo). */
        guest?(input: { accountId: string; guestId: string; sessionId: string }): Promise<boolean>
      }
      /**
       * A condição do autor da sala no Auth, sem sessão (5.5): conta ativa e sem exclusão; na
       * criança, perfil ativo e guarda vigente. Erro: o Auth não respondeu.
       */
      standing(input: SubjectStandingRequest): Promise<boolean>
      /** Só em staging. Consulta o papel atual da conta no Auth, sem confiar no token antigo. */
      activeTeam?(accountId: string): Promise<boolean>
      sleep?: (ms: number) => Promise<void>
    },
  ) {}

  async decide(raw: unknown): Promise<HostingDecisionResponse> {
    const request = HostingDecisionRequestSchema.parse(raw)
    const participant = request.purpose === 'host' ? request.author : request.participant
    // 5.4: o convidado gratuito só PARTICIPA (nunca hospeda) e tem regra própria. A sessão de
    // convidado pedindo como outra pessoa, ou pedindo para hospedar, não passa.
    const guestEdge = request.edge?.['x-auth-guest-session-id'] !== undefined
    if (participant.audience === 'guest' || guestEdge)
      return request.purpose === 'participate' && participant.audience === 'guest'
        ? this.decideGuest(request.participant, request.edge, request.session)
        : deny('session')
    const subject: HostingAuthor = { ...participant, audience: participant.audience }
    const resolved = this.actorOf(subject, request.edge)
    if ('allowed' in resolved) return resolved
    const resumePreview = request.purpose === 'host' && request.teamPreview === true
    const activeTeam = this.deps.activeTeam
    if (resumePreview && (request.edge !== null || request.session !== undefined || !activeTeam))
      return deny('session')
    // Só a abertura pela equipe ou a reconferência de uma prévia já identificada no servidor.
    // Nunca deduzimos privilégio de um prazo ausente ou de uma conta adulta ligada à criança.
    const preview =
      request.purpose === 'host' &&
      activeTeam &&
      (resumePreview ||
        (resolved.privileged &&
          (subject.audience === 'adult' || resolved.studioGrant === 'staff-preview')))
    if (preview) {
      const check = async () => {
        const [role, valid] = await Promise.all([
          activeTeam(subject.accountId),
          this.deps.standing(
            subject.profileId === subject.accountId ? { ...subject, audience: 'adult' } : subject,
          ),
        ])
        return role && valid
      }
      if (!(await this.confirmed(check))) return deny('session')
    } else if (request.edge === null && !(await this.stillHolds(request))) return deny('session')
    const actor = preview
      ? {
          ...resolved,
          privileged: true,
          ...(resumePreview && subject.audience === 'kids'
            ? { studioGrant: 'staff-preview' as const }
            : {}),
        }
      : resolved
    // A criança fala pela própria sessão de estudante; a prévia da equipe não tem chave dos pais.
    const child = subject.audience === 'kids' && subject.profileId !== subject.accountId && !preview
    // Abertura e entrada fora da sessão de estudo (5.5e): a borda confere só o token, que segue
    // válido até vencer depois de a conta ser suspensa ou entrar em remoção (a sessão de estudo a
    // borda confere no Auth a cada pedido). Sem esta pergunta, quem a reconferência tirou voltava
    // pelo mesmo token. A prévia da equipe é sempre a conta adulta de quem a abre. Corre junto com
    // a regra do editor: as duas cabem no prazo do Multiplayer.
    const standing =
      request.edge !== null && !child && !preview
        ? this.deps.standing({
            accountId: subject.accountId,
            profileId: subject.accountId,
            audience: 'adult',
          })
        : true
    const [standsNow, rights] = await Promise.all([standing, this.editorRights(request, actor)])
    if (!standsNow) return deny('session')
    if (rights === 'denied') return deny('editor_rights')
    // Prova da staging (25/12/2026): a criança importou um projeto com uma extensão que ainda vai
    // ganhar; o editor dela não o abria, mas a sala abria. Abrir sala segue a MESMA regra do editor
    // (os blocos conquistados liberam a extensão). No Kids o catálogo inteiro é a resposta do
    // PRÓPRIO editor (`blocks: null`, a prévia da equipe), nunca o papel deduzido aqui: o aceite de
    // 29/12/2026 achou a sala abrindo o que o editor recusava ao perfil da equipe. A conta adulta
    // da equipe no Família segue como antes (o papel abre o catálogo da sala).
    const wholeCatalog = subject.audience === 'kids' ? rights.blocks === null : actor.privileged
    if (
      request.purpose === 'host' &&
      request.edge !== null &&
      request.extensions !== undefined &&
      !wholeCatalog &&
      rights.blocks !== null &&
      extensionsStillToEarn(request.extensions, rights.blocks, request.language).length > 0
    )
      return deny('extension_locked')
    let accessEnd = rights.coverageEnd
    const now = this.deps.clock().getTime()
    if (child) {
      const [controls, usage] = await Promise.all([
        this.deps.parentControls.forChild(subject.profileId),
        this.deps.usage.today({
          userId: subject.profileId,
          accountId: subject.accountId,
          counted: true,
        }),
      ])
      const key =
        request.purpose === 'host' ? controls.multiplayerHost : controls.multiplayerParticipate
      if (key !== true) return deny('guardian')
      if (usage.blocked) return deny('daily_limit')
      // O fim do direito da criança: o da cobertura, o do tempo de hoje e o da prova.
      const ends = [now + CHILD_PROOF_TTL_MS]
      if (accessEnd !== null) ends.push(accessEnd.getTime())
      if (usage.remainingSeconds !== null) ends.push(now + usage.remainingSeconds * 1000)
      accessEnd = new Date(Math.min(...ends))
    }
    // A prévia também expira se o Auth parar de responder. Uma cobertura menor continua valendo.
    if (preview)
      accessEnd = new Date(Math.min(accessEnd?.getTime() ?? Infinity, now + CHILD_PROOF_TTL_MS))
    const recheckAt =
      preview || child
        ? now + CHILD_RECHECK_INTERVAL_MS
        : actor.privileged
          ? null
          : now + HOSTING_RECHECK_INTERVAL_MS
    return {
      allowed: true,
      accessEnd: accessEnd?.toISOString() ?? null,
      recheckAt: recheckAt === null ? null : new Date(recheckAt).toISOString(),
      policyVersion: preview
        ? TEAM_PREVIEW_HOSTING_POLICY_VERSION
        : EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
      rightsEpoch: 0,
    }
  }

  /**
   * O convidado gratuito (5.4) participa enquanto o perfil existe e o responsável não o apagou, e
   * enquanto a sessão de convidado vale. Não pede licença nem chave dos pais (o responsável o
   * criou para jogar; ocupa vaga da sala, não de aprendizagem). Reconfere como a criança: no
   * máximo 5 min, e a prova vale no máximo 15 min (com o Auth fora, o lugar acaba sozinho).
   * - Entrada (`edge` presente): a borda acabou de provar a sessão; o pedido tem de ser o da
   *   própria sessão de convidado (o convidado, a conta do responsável, nada de outro contexto).
   * - Reconferência (`edge: null`): a sessão de convidado guardada no lugar, da mesma conta.
   */
  private async decideGuest(
    participant: HostingParticipant,
    edge: HostingEdgeIdentity | null,
    session: HostingSession | null | undefined,
  ): Promise<HostingDecisionResponse> {
    const accountId = participant.accountId.toLowerCase()
    const guestId = participant.profileId.toLowerCase()
    if (accountId === guestId) return deny('session')
    if (edge) {
      if (
        edge['x-auth-guest-session-id'] === undefined ||
        edge['x-auth-user-status'] !== 'active' ||
        edge['x-auth-user-id']?.toLowerCase() !== guestId ||
        edge['x-auth-account-id']?.toLowerCase() !== accountId ||
        edge['x-auth-kids-context'] !== undefined ||
        edge['x-auth-kids-institution-id'] !== undefined ||
        edge['x-auth-impersonator-id'] !== undefined ||
        edge['x-auth-impersonation-mode'] !== undefined ||
        edge['x-auth-desktop-device-id'] !== undefined
      )
        return deny('session')
    } else {
      if (
        session?.kind !== 'guest' ||
        session.accountId.toLowerCase() !== accountId ||
        !this.deps.sessions.guest
      )
        return deny('session')
      const prove = this.deps.sessions.guest
      const holds = await this.confirmed(() =>
        prove({ accountId, guestId, sessionId: session.sessionId.toLowerCase() }),
      )
      if (!holds) return deny('session')
    }
    const standing = await this.deps.standing({ accountId, profileId: guestId, audience: 'guest' })
    if (!standing) return deny('session')
    const now = this.deps.clock().getTime()
    return {
      allowed: true,
      accessEnd: new Date(now + CHILD_PROOF_TTL_MS).toISOString(),
      recheckAt: new Date(now + CHILD_RECHECK_INTERVAL_MS).toISOString(),
      policyVersion: EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
      rightsEpoch: 0,
    }
  }

  /** Uma negação isolada do Auth é perguntada de novo depois de `CONFIRM_DENIAL_MS`. */
  private async confirmed(ask: () => Promise<boolean>): Promise<boolean> {
    if (await ask()) return true
    await (this.deps.sleep ?? ((ms) => new Promise((done) => setTimeout(done, ms))))(
      CONFIRM_DENIAL_MS,
    )
    return ask()
  }

  /**
   * Hospedar: o fim da cobertura do editor (`null` = sem fim) e os blocos conquistados que o editor
   * usa (`null` = a prévia da equipe, com o catálogo inteiro); participar não pede licença.
   */
  private async editorRights(
    request: HostingDecisionRequest,
    actor: FreeStudioActor,
  ): Promise<{ coverageEnd: Date | null; blocks: readonly string[] | null } | 'denied'> {
    if (request.purpose !== 'host') return { coverageEnd: null, blocks: null }
    try {
      const { access, coverageEnd } = await this.deps.freeStudio.executeWithWindow(
        actor,
        'creation',
        request.language,
      )
      return { coverageEnd, blocks: access.blocks }
    } catch (error) {
      if (error instanceof AccessDeniedError) return 'denied'
      throw error
    }
  }

  /**
   * A reconferência ainda vale? Sala (`host`): a conta e o perfil do autor seguem em condição, sem
   * sessão (sair da conta não fecha a sala dos outros). Lugar (`participate`): a sessão guardada
   * ainda vale; lugar sem sessão nega; sem o campo, é um Multiplayer anterior à 5.5 durante a
   * onda de publicação, que segue como antes. Uma negação isolada é perguntada de novo.
   */
  private async stillHolds(request: HostingDecisionRequest): Promise<boolean> {
    let ask: () => Promise<boolean>
    if (request.purpose === 'host') ask = () => this.deps.standing(request.author)
    else {
      if (request.session === undefined) return true
      const session = request.session
      if (!session || !this.sessionFits(request.participant, session)) return false
      ask = () => this.sessionHolds(request.participant, session)
    }
    return this.confirmed(ask)
  }

  /** A sessão é do tipo do público da pessoa; no adulto, da própria conta. */
  private sessionFits(subject: HostingParticipant, session: HostingSession): boolean {
    return subject.audience === 'adult'
      ? session.kind === 'regular' && session.accountId === subject.accountId
      : session.kind === 'study'
  }

  /** O Auth reconhece a sessão; na criança, pela conta dona dela (a do aparelho usado). */
  private sessionHolds(subject: HostingParticipant, session: HostingSession): Promise<boolean> {
    return subject.audience === 'adult'
      ? this.deps.sessions.regular({ accountId: session.accountId, sessionId: session.sessionId })
      : this.deps.sessions.study({
          accountId: session.accountId,
          profileId: subject.profileId,
          sessionId: session.sessionId,
        })
  }

  /** O ator do editor; só a própria pessoa, na própria sessão, pede por si. */
  private actorOf(
    subject: HostingAuthor,
    edge: HostingEdgeIdentity | null,
  ): FreeStudioActor | HostingDecisionResponse {
    // No adulto, o perfil é a própria conta (a origem guarda os dois iguais).
    if (subject.audience === 'adult' && subject.profileId !== subject.accountId)
      return deny('session')
    if (!edge)
      // A reconferência começa sem privilégios até o Auth provar a prévia.
      return {
        audience: subject.audience,
        userId: subject.profileId,
        accountId: subject.accountId,
        privileged: false,
        readOnly: false,
      }
    if (edge['x-auth-kids-institution-id'] !== undefined || edge['x-auth-app'] === 'escola')
      return deny('school')
    if (
      edge['x-auth-user-status'] !== 'active' ||
      edge['x-auth-impersonator-id'] !== undefined ||
      edge['x-auth-impersonation-mode'] !== undefined ||
      edge['x-auth-desktop-device-id'] !== undefined
    )
      return deny('session')
    let actor: FreeStudioActor
    try {
      actor = this.deps.resolveEdgeActor(edge, subject.audience)
    } catch (error) {
      if (error instanceof ForbiddenError || error instanceof UnauthorizedError)
        return deny('session')
      throw error
    }
    if (
      actor.userId.toLowerCase() !== subject.profileId.toLowerCase() ||
      actor.accountId.toLowerCase() !== subject.accountId.toLowerCase()
    )
      return deny('session')
    return actor
  }
}
