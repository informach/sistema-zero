import type { AccessAction, AccessDecision } from '@sistemazero/core/access-rights'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type { CreatedWorkRef, WorkOwnership } from '../../domain/ports/work-ownership.port'
import type { AccessDecisionService } from './access-decision.service'

/**
 * Resolução de conteúdo da criação própria (adendo de contratos da continuidade): o dono do
 * conteúdo confirma a pertença; a licença da ferramenta livre cobre a obra enquanto vigente e a
 * continuidade cobre só a própria obra depois do fim. Iniciar trabalho novo exige a licença
 * atual. Ferramenta dentro da aula (rascunho da fase) nunca vira criação livre aqui.
 */
export class WorkAccessResolver {
  constructor(
    private readonly deps: {
      decisions: Pick<AccessDecisionService, 'decide'>
      ownership: WorkOwnership
    },
  ) {}

  async decide(
    actor: VerifiedActor,
    profileId: string,
    work: CreatedWorkRef,
    action: AccessAction,
  ): Promise<AccessDecision> {
    const license = { kind: 'free_tool' as const, tool: work.tool }
    if (action === 'start')
      return this.deps.decisions.decide(actor, { profileId, resource: license, action })
    let owned: boolean
    try {
      owned = await this.deps.ownership.owns(profileId, work)
    } catch {
      return {
        status: 'temporarily_unavailable',
        reason: 'runtime_unavailable',
        retryAfterSeconds: 2,
      }
    }
    if (!owned) return { status: 'denied', reason: 'policy_blocked' }
    const byLicense = await this.deps.decisions.decide(actor, {
      profileId,
      resource: license,
      action,
    })
    if (byLicense.status === 'allowed' || byLicense.status === 'temporarily_unavailable')
      return byLicense
    const byContinuity = await this.deps.decisions.decide(actor, {
      profileId,
      resource: work,
      action,
    })
    return byContinuity.status === 'allowed' || byContinuity.status === 'temporarily_unavailable'
      ? byContinuity
      : byLicense
  }
}
