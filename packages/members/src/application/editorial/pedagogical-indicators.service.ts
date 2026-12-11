import { indicatorGuideReferences } from '@sistemazero/core/pedagogical-guide/indicator-references'
import {
  type PedagogicalContentOptions,
  type PedagogicalContentQuery,
  PedagogicalContentQuerySchema,
  type PedagogicalIndicatorFilters,
  PedagogicalIndicatorFiltersSchema,
  type PedagogicalIndicators,
} from '@sistemazero/core/pedagogical-indicators'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { ValidationError } from '../../domain/shared/errors'
export interface PedagogicalIndicatorsReader {
  contents(
    query: PedagogicalContentQuery,
    courseIds: readonly string[] | null,
  ): Promise<PedagogicalContentOptions>
  read(input: {
    filters: PedagogicalIndicatorFilters
    now: Date
    courseIds: readonly string[] | null
    excludeAccountIds: readonly string[]
  }): Promise<PedagogicalIndicators>
}
export class PedagogicalIndicatorsService {
  constructor(
    private readonly reader: PedagogicalIndicatorsReader,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  contents(raw: unknown, courseIds: readonly string[] | null) {
    const parsed = PedagogicalContentQuerySchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Busca de conteúdos inválida.')
    return this.reader.contents(parsed.data, courseIds)
  }
  read(
    raw: unknown,
    courseIds: readonly string[] | null,
    excludeAccountIds: readonly string[] = [],
  ) {
    const parsed = PedagogicalIndicatorFiltersSchema.safeParse(raw)
    if (!parsed.success)
      throw new ValidationError(parsed.error.issues[0]?.message ?? 'Filtros inválidos.')
    const filters = parsed.data,
      now = this.clock()
    if (filters.to > saoPauloDayKey(now))
      throw new ValidationError('O período não pode terminar no futuro.')
    if (filters.objectiveRef && !indicatorGuideReferences(filters).length)
      throw new ValidationError('O objetivo não pertence à faixa e à área escolhidas.')
    if (
      excludeAccountIds.length > 200 ||
      excludeAccountIds.some(
        (id) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id),
      )
    )
      throw new ValidationError('Lista de exclusões inválida.')
    // The course list is server-qualified; a teacher never chooses exclusions or a wider scope.
    return this.reader.read({
      filters,
      now,
      courseIds,
      excludeAccountIds: courseIds === null ? excludeAccountIds : [],
    })
  }
}
