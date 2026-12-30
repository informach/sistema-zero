import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  type ChildUsageView,
  childUsageView,
  lastUsageDays,
  type UsageBeatAction,
  type UsageStatus,
  usageStatus,
} from '@sistemazero/core/usage-time'
import type {
  FirstClockAuthority,
  UsageTimeRepository,
} from '../../domain/ports/usage-time-repository.port'
import type { ParentControlsService } from '../parent-controls/parent-controls.service'

/** Quem manda o batimento. Só a criança na própria sessão conta; equipe e suporte, não. */
export interface UsageActor {
  /** O perfil da criança. */
  userId: string
  /** A conta do responsável. */
  accountId: string
  counted: boolean
}

/** O que não conta nunca fecha nem avisa (a equipe testando, o suporte olhando). */
const NOT_COUNTED: UsageStatus = usageStatus(0, DEFAULT_PARENT_CONTROLS, false)

/**
 * Tempo de uso da área da criança (Famílias e Escolas, lote 4). O batimento soma; a área da criança
 * lê se o limite dos pais chegou; os pais leem o dia e a semana na aba Limites.
 */
export class UsageTimeService {
  constructor(
    private readonly repository: UsageTimeRepository,
    private readonly parentControls: ParentControlsService,
    private readonly clock: () => Date,
  ) {}

  async heartbeat(
    actor: UsageActor & { firstClock: FirstClockAuthority },
    action: UsageBeatAction,
    tabId: string,
  ): Promise<UsageStatus> {
    if (!actor.counted) return NOT_COUNTED
    const seconds = await this.repository.beat({
      firstClock: actor.firstClock,
      userId: actor.userId,
      accountId: actor.accountId,
      now: this.clock(),
      action,
      tabId,
    })
    return usageStatus(seconds, await this.parentControls.forChild(actor.userId), true)
  }

  /** Só lê (o layout da área da criança, no primeiro quadro). Não conta tempo. */
  async today(actor: UsageActor): Promise<UsageStatus> {
    if (!actor.counted) return NOT_COUNTED
    const [seconds, controls] = await Promise.all([
      this.repository.secondsOn(actor.userId, saoPauloDayKey(this.clock())),
      this.parentControls.forChild(actor.userId),
    ])
    return usageStatus(seconds, controls, true)
  }

  /** Leitura parental com guarda e read_progress atuais, independente do vínculo financeiro. */
  async childUsage(actor: ParentProfileActor, profileId: string): Promise<ChildUsageView> {
    const selection = await this.parentControls.authorize(actor, profileId, 'read_progress')
    const now = this.clock()
    const days = lastUsageDays(now, 7)
    const rows = await this.repository.days(
      selection.profileId,
      days[0] as string,
      days[6] as string,
    )
    this.parentControls.assertCurrent(selection)
    return childUsageView(now, rows)
  }
}
