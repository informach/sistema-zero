import {
  type BusinessStats,
  type ExitReason,
  type MetricsExclusionView,
  metricsExclusionInputSchema,
} from '@sistemazero/core/business-metrics'
import { DomainError, ValidationError } from '@sistemazero/core/errors'
import type { BusinessMetricsRepository } from '../../domain/ports/business-metrics.port'
import { SubscriptionNotFoundError } from '../../domain/subscription/subscription.errors'

export class MetricsExclusionError extends DomainError {
  constructor(
    readonly code: 'METRICS_EXCLUSION_CONFLICT' | 'METRICS_EXCLUSION_NOT_FOUND',
    message: string,
  ) {
    super(message)
  }
}

type Repository = Pick<
  BusinessMetricsRepository,
  'listExclusions' | 'addExclusion' | 'removeExclusion' | 'businessStats'
>

/**
 * Leituras de negócio (melhoria do admin, Lote 12) e as contas de teste que ficam fora delas.
 * Marcar e desmarcar é da administração; a equipe lê.
 */
export class BusinessMetricsService {
  constructor(
    private readonly repository: Repository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async exclusions(): Promise<{ exclusions: MetricsExclusionView[] }> {
    return { exclusions: await this.repository.listExclusions() }
  }

  async markExclusion(
    actor: { userId: string; name: string },
    body: unknown,
  ): Promise<MetricsExclusionView> {
    const parsed = metricsExclusionInputSchema.safeParse(body)
    if (!parsed.success)
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Confira os campos.')
    const created = await this.repository.addExclusion(parsed.data, actor, this.clock())
    if (!created)
      throw new MetricsExclusionError(
        'METRICS_EXCLUSION_CONFLICT',
        'Esta conta ou e-mail já está marcado como conta de teste.',
      )
    return created
  }

  async unmarkExclusion(actorId: string, id: string): Promise<{ removed: true }> {
    if (!(await this.repository.removeExclusion(id, actorId, this.clock())))
      throw new MetricsExclusionError(
        'METRICS_EXCLUSION_NOT_FOUND',
        'Esta conta de teste já foi desmarcada.',
      )
    return { removed: true }
  }

  stats(input: {
    from: Date
    to: Date
    prepaidOfferIds: readonly string[]
  }): Promise<BusinessStats> {
    if (input.from.getTime() > input.to.getTime())
      throw new ValidationError('O começo do período vem antes do fim.')
    if (input.to.getTime() - input.from.getTime() > 400 * 86_400_000)
      throw new ValidationError('O período vai até 400 dias.')
    return this.repository.businessStats({ ...input, now: this.clock() })
  }
}

/**
 * O motivo que a família escolhe ao cancelar pela conta. Confere que a assinatura é da pessoa
 * (a mesma régua do cancelamento) antes de gravar; o cancelamento segue o caminho de sempre.
 */
export class RecordExitReasonService {
  constructor(
    private readonly myRead: {
      findByEmailAndId(email: string, id: string): Promise<{ id: string } | null>
    },
    private readonly repository: Pick<BusinessMetricsRepository, 'recordExitReason'>,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async execute(input: {
    email: string
    subscriptionId: string
    reason: ExitReason
    actorId: string
  }): Promise<void> {
    const owned = await this.myRead.findByEmailAndId(input.email, input.subscriptionId)
    if (!owned) throw new SubscriptionNotFoundError(input.subscriptionId)
    await this.repository.recordExitReason(owned.id, input.reason, input.actorId, this.clock())
  }

  /** O motivo pela família (lote 6): a assinatura já foi escopada pela família do Auth. */
  async executeForFamily(input: {
    familyRead: { findByFamilyAndId(familyId: string, id: string): Promise<{ id: string } | null> }
    familyId: string
    subscriptionId: string
    reason: ExitReason
    actorId: string
  }): Promise<void> {
    const owned = await input.familyRead.findByFamilyAndId(input.familyId, input.subscriptionId)
    if (!owned) throw new SubscriptionNotFoundError(input.subscriptionId)
    await this.repository.recordExitReason(owned.id, input.reason, input.actorId, this.clock())
  }
}
