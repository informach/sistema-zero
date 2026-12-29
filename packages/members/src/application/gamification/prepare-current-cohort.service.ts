import { randomUUID } from 'node:crypto'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import {
  type RankingCohortFacts,
  RankingCohortFactsRequestSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import {
  type CohortCapture,
  type CohortScope,
  CohortScopeSchema,
  CurrentCohortEvidence,
  CurrentCohortWindow,
} from '../../domain/gamification/current-cohort'
import type { GamificationCohortRepository } from '../../domain/ports/gamification-cohort.port'
import type { RankingCohortFactsAuthority } from '../../domain/ports/ranking-cohort-facts.port'
import { canonicalJson } from '../../domain/shared/stable-json'

/** Preparação privada completa. Não calcula ranking/liga nem publica dados dos pares. */
export class PrepareCurrentCohortService {
  constructor(
    private readonly store: GamificationCohortRepository,
    private readonly authority: RankingCohortFactsAuthority,
    private readonly clock: () => Date,
  ) {}
  async prepare(
    viewer: CurrentLearningActorContext,
    input: CohortScope,
    budget?: { validUntil?: string; signal?: AbortSignal },
  ) {
    const window = CurrentCohortWindow.begin(viewer, this.clock, randomUUID()),
      scope = CohortScopeSchema.parse(input)
    if (budget?.validUntil) window.narrow(budget.validUntil)
    if (budget?.signal) window.restrictSignal(budget.signal)
    if (scope.audience !== (viewer.identity.kind === 'learner_profile' ? 'kids' : 'adult'))
      return window.fail()
    const capture = await this.store.capture(scope, window)
    window.assertCurrent()
    if (canonicalJson(capture.scope) !== canonicalJson(scope)) return window.fail()
    const batches: CohortCapture['candidates'][] = []
    for (let start = 0; start < capture.candidates.length; start += 50)
      batches.push(capture.candidates.slice(start, start + 50))
    const frames: RankingCohortFacts[] = new Array(batches.length)
    let next = 0
    const work = async () => {
      while (next < batches.length) {
        const index = next++,
          batch = batches[index]
        if (!batch) return window.fail()
        const request = RankingCohortFactsRequestSchema.parse({
          purpose: 'ranking_cohort_facts_v1',
          operationId: window.operationId,
          targets: batch.map((row) => row.target),
          window: { checkedAt: window.checkedAt, validUntil: window.validUntil },
        })
        frames[index] = await this.authority.read(request, window)
        window.assertCurrent()
      }
    }
    const workers = Array.from({ length: Math.min(4, batches.length) }, work)
    try {
      await Promise.all(workers)
      return CurrentCohortEvidence.accept(window, capture, frames)
    } catch {
      // Consumir todas as rejeições: nenhum worker tardio vira uma coorte parcial.
      await Promise.allSettled(workers)
      return window.fail()
    }
  }
}
