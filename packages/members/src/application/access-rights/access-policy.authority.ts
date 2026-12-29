import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import type { ParentControls } from '@sistemazero/core/parent-controls'
import type { AccessPolicyFacts, AccessSelection } from '../../domain/access-rights/access-facts'
import { accessPolicyFacts } from '../../domain/access-rights/access-policy'
import type { AccessPolicyAuthority } from '../../domain/ports/access-scope.port'
import type { WorkOwnership } from '../../domain/ports/work-ownership.port'

/** A política vale pouco: cada operação pergunta de novo (igual à janela de identidade). */
export const ACCESS_POLICY_TTL_MS = 2_000

/**
 * Controle parental, tempo do dia e escopo do trabalho próprio, separados da licença. Falha de
 * leitura devolve `null`: a decisão vira indisponível, nunca liberada nem "sem plano".
 */
export class MembersAccessPolicyAuthority implements AccessPolicyAuthority {
  constructor(
    private readonly deps: {
      parentControls: { forChild(profileId: string): Promise<ParentControls> }
      usage: {
        today(actor: { userId: string; accountId: string; counted: boolean }): Promise<{
          blocked: boolean
        }>
      }
      ownership: WorkOwnership
      clock: () => Date
      logger: Logger
    },
  ) {}

  async policy(
    actor: VerifiedActor,
    selection: AccessSelection,
  ): Promise<AccessPolicyFacts | null> {
    if (actor.kind === 'service') return null
    const learner = actor.kind === 'learner'
    const [controls, limit, owned] = await Promise.all([
      this.read('controls', () => this.deps.parentControls.forChild(selection.profileId)),
      learner
        ? this.read(
            'usage',
            async () =>
              (
                await this.deps.usage.today({
                  userId: selection.profileId,
                  accountId: actor.actorId,
                  counted: true,
                })
              ).blocked,
          )
        : Promise.resolve(false),
      selection.resource.kind === 'created_work'
        ? this.read('ownership', () =>
            this.deps.ownership.owns(
              selection.profileId,
              selection.resource as Extract<typeof selection.resource, { kind: 'created_work' }>,
            ),
          )
        : Promise.resolve(true),
    ])
    return accessPolicyFacts({
      actorKind: actor.kind,
      resource: selection.resource,
      controls,
      dailyLimitReached: limit,
      workOwnedByProfile: owned,
      validUntil: new Date(this.deps.clock().getTime() + ACCESS_POLICY_TTL_MS),
    })
  }

  private async read<T>(fact: string, load: () => Promise<T>): Promise<T | null> {
    try {
      return await load()
    } catch (error) {
      this.deps.logger.error('access.policy.fact_unavailable', {
        fact,
        error: error instanceof Error ? error.name : 'unknown',
      })
      return null
    }
  }
}
