import {
  EntitlementConflictError,
  EntitlementNotFoundError,
  InvalidEntitlementCommandError,
} from '../../domain/entitlement/entitlement.errors'
import type {
  EntitlementAction,
  EntitlementAdminUnitOfWork,
} from '../../domain/ports/entitlement-admin-transaction.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import { invalidateToolOwnership } from '../creations/tool-ownership-cache'
import { type AdminEntitlementView, toAdminEntitlementView } from '../mappers/admin-views'

export type { EntitlementAction } from '../../domain/ports/entitlement-admin-transaction.port'

export interface ManageEntitlementCommand {
  id: string
  action: EntitlementAction
  /** Authenticated Gateway actor; required by the production transaction, never manufactured. */
  actorId?: string
  /** Obrigatório p/ `extend` (nova validade). ISO já parseada na borda. */
  expiresAt?: Date
}

/**
 * Gestão admin de uma matrícula específica: revogar (corte imediato), expirar (fim
 * natural) ou estender a validade. `extend` numa matrícula REVOGADA reativa
 * explicitamente (`reactivate`) — é o caminho documentado de recuperação ("use
 * estender"); antes era um no-op silencioso (o `extendTo` nunca toca `revoked`,
 * regra do ciclo de assinatura). Carrega por id, aplica a transição no agregado e
 * persiste com concorrência otimista (`version`). Re-lê p/ devolver a versão atual.
 */
export class ManageEntitlementService {
  constructor(
    private readonly unitOfWork: EntitlementAdminUnitOfWork,
    private readonly access: Pick<EntitlementRepository, 'readAccessByIds'>,
  ) {}

  async execute(cmd: ManageEntitlementCommand): Promise<AdminEntitlementView> {
    const input = {
      ...cmd,
      ...(cmd.expiresAt ? { expiresAt: new Date(cmd.expiresAt.getTime()) } : {}),
    }
    const result = await this.unitOfWork.run(input, (scope) =>
      this.apply(input, scope.entitlements, scope.now),
    )
    // Invalidate only after the transaction has committed.
    if (input.action !== 'extend') invalidateToolOwnership(result.userId)
    // Resolve the response after commit: a read failure must never undo an accepted revoke.
    const models = await this.access.readAccessByIds(result.userId, [result.id], result.now)
    const model = models.get(result.id)
    if (!model) throw new EntitlementNotFoundError()
    return toAdminEntitlementView(model)
  }

  private async apply(
    cmd: ManageEntitlementCommand,
    repository: EntitlementRepository,
    now: Date,
  ): Promise<{ id: string; userId: string; now: Date }> {
    const entitlement = await repository.findById(cmd.id)
    if (!entitlement) throw new EntitlementNotFoundError()
    if (!Number.isFinite(now.getTime()))
      throw new InvalidEntitlementCommandError('Não foi possível conferir o horário da alteração.')
    switch (cmd.action) {
      case 'revoke':
        entitlement.revoke(now)
        break
      case 'expire':
        entitlement.expire(now)
        break
      case 'extend':
        if (!cmd.expiresAt) {
          throw new InvalidEntitlementCommandError('A ação "extend" exige expiresAt')
        }
        // A nova validade precisa estar no FUTURO: estender com uma data passada não
        // reativa (o acesso continua negado) e antes virava um no-op silencioso que
        // ainda respondia 200 e movia o `expiresAt` p/ uma data morta. 400 claro.
        if (
          !Number.isFinite(cmd.expiresAt.getTime()) ||
          cmd.expiresAt.getUTCFullYear() > 9999 ||
          cmd.expiresAt.getTime() <= now.getTime()
        ) {
          throw new InvalidEntitlementCommandError(
            'A nova validade de "extend" precisa estar no futuro',
          )
        }
        // `extend` numa matrícula NÃO-ativa (revogada OU expirada) reativa explicitamente
        // — é o caminho documentado de recuperação. Numa ativa, só estende p/ frente.
        if (entitlement.status === 'active') {
          // An extension cannot replace an already unlimited active grant with a deadline.
          // Keep billing-cycle null handling inside its own financial operation.
          if (entitlement.expiresAt !== null) entitlement.extendTo(cmd.expiresAt, now)
        } else entitlement.reactivate(cmd.expiresAt, now)
        break
    }

    const ok = await repository.update(entitlement)
    if (!ok) throw new EntitlementConflictError('Conflito de concorrência ao atualizar a matrícula')
    return { id: entitlement.id, userId: entitlement.userId, now: new Date(now.getTime()) }
  }
}
