import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LEARNING_INDICATORS_MAX_EXCLUSIONS } from '@sistemazero/core/learning-indicators'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import type {
  AiUsageMonthStats,
  AiUsageRepository,
} from '../../domain/ports/ai-usage-repository.port'
import { ValidationError } from '../../domain/shared/errors'

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/
const TOP_ACCOUNTS_LIMIT = 20

/**
 * Agregados de uso de IA para o painel admin: total do mês, uso de hoje, contas
 * distintas, breakdown por feature, série por dia e top contas (com a flag
 * `privileged` para o painel rotular a equipe). `month` ausente → mês civil SP
 * corrente; formato inválido → 400.
 */
export class GetAiUsageStatsService {
  constructor(
    private readonly aiUsage: AiUsageRepository,
    private readonly clock: () => Date,
    private readonly studio?: Pick<
      import('../../domain/ports/studio-ai-usage.port').StudioAiUsageRepository,
      'stats'
    >,
  ) {}

  async execute(month?: string, rawExclusions?: string): Promise<AiUsageMonthStats> {
    const excludeAccountIds = rawExclusions ? [...new Set(rawExclusions.split(','))] : []
    if (
      excludeAccountIds.length > LEARNING_INDICATORS_MAX_EXCLUSIONS ||
      excludeAccountIds.some((id) => !IdentityUuidSchema.safeParse(id).success)
    )
      throw new ValidationError('Contas de teste inválidas ou acima do limite.')
    const today = localDateSaoPaulo(this.clock())
    const target = month ?? today.slice(0, 7)
    if (!MONTH_RE.test(target)) {
      throw new ValidationError('Mês inválido (esperado YYYY-MM)')
    }
    const [usage, studioCosts] = await Promise.all([
      this.aiUsage.statsForMonth(target, today, TOP_ACCOUNTS_LIMIT),
      this.studio?.stats(target, this.clock(), excludeAccountIds),
    ])
    return { ...usage, ...(studioCosts ? { studioCosts } : {}) }
  }
}
