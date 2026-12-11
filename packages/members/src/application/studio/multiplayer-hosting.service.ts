import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
  type HostingDecisionRequest,
  HostingDecisionRequestSchema,
  type HostingDecisionResponse,
} from '@sistemazero/core/multiplayer/hosting-decision'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { FreeStudioAccessService, FreeStudioActor } from './free-studio-access.service'

type Edge = Record<string, string | undefined>

/** Teto entre reconferências de uma sala aberta (revogação, reembolso). */
export const HOSTING_RECHECK_INTERVAL_MS = 60 * 60_000

const deny = (reason: 'editor_rights' | 'session' | 'school'): HostingDecisionResponse => ({
  allowed: false,
  reason,
})

/**
 * Etapa 5.1 do Multiplayer: o autor hospeda o próprio jogo enquanto a regra do EDITOR o deixa
 * criar no Estúdio Completo (produto, faixa e curso da linguagem). É a mesma decisão do
 * `FreeStudioAccessService`, para que nenhuma matrícula antiga mude e o Multiplayer não vire compra
 * à parte. O prazo devolvido é o próximo instante em que a posse pode mudar; a sala reconfere nele.
 * Escola, computador e suporte ficam de fora até as etapas próprias.
 */
export class MultiplayerHostingService {
  constructor(
    private readonly deps: {
      freeStudio: Pick<FreeStudioAccessService, 'executeWithWindow'>
      clock: () => Date
      /**
       * Prova da sessão: `resolveStudioFreeActor` da borda HTTP (a mesma do editor), injetada para
       * a aplicação não importar a interface.
       */
      resolveEdgeActor: (edge: Edge, audience: 'kids' | 'adult') => FreeStudioActor
    },
  ) {}

  async decide(raw: unknown): Promise<HostingDecisionResponse> {
    const request = HostingDecisionRequestSchema.parse(raw)
    const actor = this.actorOf(request)
    if ('allowed' in actor) return actor
    let coverageEnd: Date | null
    try {
      ;({ coverageEnd } = await this.deps.freeStudio.executeWithWindow(
        actor,
        'creation',
        request.language,
      ))
    } catch (error) {
      if (error instanceof AccessDeniedError) return deny('editor_rights')
      throw error
    }
    const now = this.deps.clock()
    return {
      allowed: true,
      accessEnd: coverageEnd?.toISOString() ?? null,
      // A prévia da equipe não é reconhecida sem sessão: não reconfere. As outras salas
      // reconferem no teto, para revogação e reembolso (que tiram a fonte antes do fim) valerem.
      recheckAt: actor.privileged
        ? null
        : new Date(now.getTime() + HOSTING_RECHECK_INTERVAL_MS).toISOString(),
      policyVersion: EDITOR_RIGHTS_HOSTING_POLICY_VERSION,
      rightsEpoch: 0,
    }
  }

  /** O ator do editor; só o próprio autor, na própria sessão, abre a sala do projeto salvo. */
  private actorOf(request: HostingDecisionRequest): FreeStudioActor | HostingDecisionResponse {
    const { author, edge } = request
    // No adulto, o perfil autor é a própria conta (a origem guarda os dois iguais).
    if (author.audience === 'adult' && author.profileId !== author.accountId) return deny('session')
    if (!edge)
      // Reconferência do prazo de uma sala aberta: pelo autor, sem prévia da equipe.
      return {
        audience: author.audience,
        userId: author.profileId,
        accountId: author.accountId,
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
      actor = this.deps.resolveEdgeActor(edge, author.audience)
    } catch (error) {
      if (error instanceof ForbiddenError || error instanceof UnauthorizedError)
        return deny('session')
      throw error
    }
    if (
      actor.userId.toLowerCase() !== author.profileId.toLowerCase() ||
      actor.accountId.toLowerCase() !== author.accountId.toLowerCase()
    )
      return deny('session')
    return actor
  }
}
