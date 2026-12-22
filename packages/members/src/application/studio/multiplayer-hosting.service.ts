import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
  type HostingAuthor,
  type HostingDecisionRequest,
  HostingDecisionRequestSchema,
  type HostingDecisionResponse,
  type HostingEdgeIdentity,
  type HostingSession,
} from '@sistemazero/core/multiplayer/hosting-decision'
import type { ParentControls } from '@sistemazero/core/parent-controls'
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
      }
      /**
       * A condição do autor da sala no Auth, sem sessão (5.5): conta ativa e sem exclusão; na
       * criança, perfil ativo e guarda vigente. Erro: o Auth não respondeu.
       */
      standing(input: HostingAuthor): Promise<boolean>
      sleep?: (ms: number) => Promise<void>
    },
  ) {}

  async decide(raw: unknown): Promise<HostingDecisionResponse> {
    const request = HostingDecisionRequestSchema.parse(raw)
    const subject = request.purpose === 'host' ? request.author : request.participant
    const actor = this.actorOf(subject, request.edge)
    if ('allowed' in actor) return actor
    // Reconferência (5.5): a sala pela condição do autor; o lugar pela sessão de quem o ocupa.
    if (request.edge === null && !(await this.stillHolds(request))) return deny('session')
    // A criança fala pela própria sessão de estudante; a prévia da equipe não tem chave dos pais.
    const child = subject.audience === 'kids' && !actor.privileged
    // Abertura e entrada fora da sessão de estudo (5.5e): a borda confere só o token, que segue
    // válido até vencer depois de a conta ser suspensa ou entrar em remoção (a sessão de estudo a
    // borda confere no Auth a cada pedido). Sem esta pergunta, quem a reconferência tirou voltava
    // pelo mesmo token. A prévia da equipe é sempre a conta adulta de quem a abre. Corre junto com
    // a regra do editor: as duas cabem no prazo do Multiplayer.
    const standing =
      request.edge !== null && !child
        ? this.deps.standing({
            accountId: subject.accountId,
            profileId: subject.accountId,
            audience: 'adult',
          })
        : true
    const [standsNow, rights] = await Promise.all([standing, this.editorRights(request, actor)])
    if (!standsNow) return deny('session')
    if (rights === 'denied') return deny('editor_rights')
    let accessEnd = rights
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
    const recheckAt = actor.privileged
      ? // A prévia da equipe não é reconhecida sem sessão: não reconfere.
        null
      : child
        ? now + CHILD_RECHECK_INTERVAL_MS
        : request.purpose === 'host'
          ? // Revogação e reembolso tiram a fonte antes do fim: a sala reconfere no teto.
            now + HOSTING_RECHECK_INTERVAL_MS
          : // O adulto participante não tem chave nem fonte, mas a conta e a sessão podem cair.
            now + HOSTING_RECHECK_INTERVAL_MS
    return {
      allowed: true,
      accessEnd: accessEnd?.toISOString() ?? null,
      recheckAt: recheckAt === null ? null : new Date(recheckAt).toISOString(),
      policyVersion: EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
      rightsEpoch: 0,
    }
  }

  /** Hospedar: o fim da cobertura do editor (`null` = sem fim); participar não pede licença. */
  private async editorRights(
    request: HostingDecisionRequest,
    actor: FreeStudioActor,
  ): Promise<Date | null | 'denied'> {
    if (request.purpose !== 'host') return null
    try {
      const { coverageEnd } = await this.deps.freeStudio.executeWithWindow(
        actor,
        'creation',
        request.language,
      )
      return coverageEnd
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
    if (await ask()) return true
    await (this.deps.sleep ?? ((ms) => new Promise((done) => setTimeout(done, ms))))(
      CONFIRM_DENIAL_MS,
    )
    return ask()
  }

  /** A sessão é do tipo do público da pessoa; no adulto, da própria conta. */
  private sessionFits(subject: HostingAuthor, session: HostingSession): boolean {
    return subject.audience === 'adult'
      ? session.kind === 'regular' && session.accountId === subject.accountId
      : session.kind === 'study'
  }

  /** O Auth reconhece a sessão; na criança, pela conta dona dela (a do aparelho usado). */
  private sessionHolds(subject: HostingAuthor, session: HostingSession): Promise<boolean> {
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
      // Reconferência de uma sala aberta: pela pessoa, sem prévia da equipe.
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
