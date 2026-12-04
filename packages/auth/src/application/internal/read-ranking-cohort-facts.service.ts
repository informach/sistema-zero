import {
  type RankingCohortFactsRequest,
  RankingCohortFactsRequestSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import type { RankingCohortFactsRepository } from '../../domain/ports/ranking-cohort-facts.port'

export class ReadRankingCohortFactsService {
  constructor(private readonly repository: RankingCohortFactsRepository) {}
  execute(input: RankingCohortFactsRequest) {
    return this.repository.read(RankingCohortFactsRequestSchema.parse(input))
  }
}
