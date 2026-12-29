import {
  type AccessDecision,
  type LearnerAccessDecisionRequest,
  LearnerAccessDecisionRequestSchema,
} from '@sistemazero/core/access-rights'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearnerStorageScope } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { AccessDecisionService } from './access-decision.service'

/**
 * Decisão para a sessão de estudo que um serviço dono do recurso recebeu da borda. O ator vem só
 * da prova atual do Auth (learner-storage, com `verifiedActor` atestado); nenhum id do pedido
 * vira autoridade. Auth fora = indisponível, nunca liberado nem "sem plano".
 */
export class LearnerAccessService {
  constructor(
    private readonly deps: {
      learner: {
        resolve(
          actor: LearnerAccessDecisionRequest['actor'],
        ): Promise<Extract<LearnerStorageScope, { state: 'resolved' }>>
      }
      decisions: Pick<AccessDecisionService, 'decide'>
      rights: Pick<AccessRightsRepository, 'recordDecision'>
      clock: () => Date
      id: () => string
      logger: Logger
    },
  ) {}

  /**
   * Uma instância por listagem. Só as consultas simultâneas ao Auth para a mesma
   * sessão compartilham a chamada em curso. A próxima leva consulta de novo.
   * Escopo do recurso, licença, controles e auditoria continuam por biblioteca.
   */
  forLibraryPage(): LearnerAccessService {
    const pending = new Map<string, ReturnType<typeof this.deps.learner.resolve>>()
    return new LearnerAccessService({
      ...this.deps,
      learner: {
        resolve: (actor) => {
          const key = JSON.stringify(actor)
          const current = pending.get(key)
          if (current) return current
          const lookup = this.deps.learner.resolve(actor).finally(() => {
            pending.delete(key)
          })
          pending.set(key, lookup)
          return lookup
        },
      },
    })
  }

  async decide(
    input: LearnerAccessDecisionRequest,
    dispatch?: 'map_read',
  ): Promise<AccessDecision> {
    const request = LearnerAccessDecisionRequestSchema.parse(input)
    const selection = {
      profileId: request.actor.profileId,
      resource: request.resource,
      action: request.action,
    }
    let scope: Extract<LearnerStorageScope, { state: 'resolved' }>
    try {
      scope = await this.deps.learner.resolve(request.actor)
    } catch (error) {
      const denied = error instanceof ForbiddenError
      if (!denied)
        this.deps.logger.error('access.learner_identity.unavailable', {
          error: error instanceof Error ? error.name : 'unknown',
        })
      const decision: AccessDecision = denied
        ? { status: 'denied', reason: 'policy_blocked' }
        : {
            status: 'temporarily_unavailable',
            reason: 'identity_unavailable',
            retryAfterSeconds: 2,
          }
      return this.recorded(request.actor.userId, selection, decision)
    }
    if (
      scope.verifiedActor.kind !== 'learner' ||
      scope.verifiedActor.effectiveProfileId !== request.actor.profileId ||
      scope.verifiedActor.actorId !== request.actor.userId ||
      scope.verifiedActor.sessionId !== request.actor.sessionId
    ) {
      this.deps.logger.error('access.learner_identity.mismatch', {})
      return this.recorded(request.actor.userId, selection, {
        status: 'temporarily_unavailable',
        reason: 'identity_unavailable',
        retryAfterSeconds: 2,
      })
    }
    return this.deps.decisions.decide(scope.verifiedActor, selection, undefined, dispatch)
  }

  /** Decisão tomada sem chegar ao serviço de decisão: também é auditada (sem auditoria, indisponível). */
  private async recorded(
    actorUserId: string,
    selection: {
      profileId: string
      resource: LearnerAccessDecisionRequest['resource']
      action: LearnerAccessDecisionRequest['action']
    },
    decision: AccessDecision,
  ): Promise<AccessDecision> {
    try {
      await this.deps.rights.recordDecision({
        id: this.deps.id(),
        actorUserId,
        selection,
        decision,
        at: this.deps.clock(),
      })
    } catch {
      return {
        status: 'temporarily_unavailable',
        reason: 'runtime_unavailable',
        retryAfterSeconds: 2,
      }
    }
    return decision
  }
}
