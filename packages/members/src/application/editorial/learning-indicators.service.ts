import {
  LEARNING_INDICATORS_MAX_EXCLUSIONS,
  type LearningIndicators,
} from '@sistemazero/core/learning-indicators'
import { ValidationError } from '../../domain/shared/errors'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface LearningIndicatorsReader {
  read(input: {
    from: Date
    to: Date
    now: Date
    excludeAccountIds: readonly string[]
    /** `null` = todos os cursos; uma lista = só estes (o professor, Lote 16). */
    courseIds: readonly string[] | null
  }): Promise<LearningIndicators>
}

/**
 * Indicadores de aprendizagem (melhoria do admin, Lote 13): período de até 366 dias, sem as contas
 * de teste que o BFF manda (separadas por vírgula).
 */
export class LearningIndicatorsService {
  constructor(
    private readonly reader: LearningIndicatorsReader,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  read(
    input: {
      from?: string
      to?: string
      excludeAccountIds?: string
    },
    courseIds: readonly string[] | null = null,
  ): Promise<LearningIndicators> {
    const now = this.clock()
    const to = input.to ? new Date(input.to) : now
    const from = input.from ? new Date(input.from) : new Date(to.getTime() - 30 * 86_400_000)
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from >= to)
      throw new ValidationError('O período não está certo.')
    if (to.getTime() - from.getTime() > 366 * 86_400_000)
      throw new ValidationError('O período vai até 366 dias.')
    const excludeAccountIds = [
      ...new Set(
        (input.excludeAccountIds ?? '')
          .split(',')
          .map((id) => id.trim().toLowerCase())
          .filter(Boolean),
      ),
    ]
    if (excludeAccountIds.length > LEARNING_INDICATORS_MAX_EXCLUSIONS)
      throw new ValidationError('Contas de teste demais na leitura.')
    if (excludeAccountIds.some((id) => !UUID.test(id)))
      throw new ValidationError('A lista de contas de teste não está certa.')
    return this.reader.read({ from, to, now, excludeAccountIds, courseIds })
  }
}
