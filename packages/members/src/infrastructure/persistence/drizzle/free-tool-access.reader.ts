import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { sql } from 'drizzle-orm'
import { FreeToolAccessUnavailableError } from '../../../domain/creations/authorized-free-tool-context'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type {
  FreeToolAccessFacts,
  FreeToolAccessReader,
  FreeToolAccessReadWindow,
  FreeToolSubjectReader,
} from '../../../domain/ports/free-tool-access-reader.port'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import type { Database } from './db'
import { readActiveEntitlements } from './entitlement.repository'
import { readFreeToolAccessFactsOn } from './free-tool-access-facts'
import { withLearningStorageRead } from './learning-storage-context'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Fonte preparada: identidade, legado V1 e fatos de política no mesmo snapshot readonly. */
export class DrizzleFreeToolAccessReader implements FreeToolAccessReader, FreeToolSubjectReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  private async run<T>(
    context: CurrentLearningActorContext,
    window: FreeToolAccessReadWindow,
    work: (tx: Tx, budget: () => Promise<void>, creation: LearningCreationContext) => Promise<T>,
  ): Promise<T> {
    try {
      window.assertCurrent()
      const creation = LearningCreationContext.capture(context, this.clock)
      creation.restrictUntil(window.validUntil)
      return await withLearningStorageRead(
        this.db,
        creation.storage,
        this.clock,
        async (tx, _identity, originalBudget) => {
          const budget = async () => {
            await originalBudget()
            const at = window.assertCurrent(),
              remaining = Math.ceil(
                Math.min(Date.parse(window.validUntil), Date.parse(context.validUntil)) - at,
              )
            if (!Number.isFinite(remaining) || remaining <= 0)
              throw new FreeToolAccessUnavailableError()
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            window.assertCurrent()
          }
          await qualifyCreationSubjectGeneration(tx, creation, false, budget)
          const answer = await work(tx, budget, creation)
          window.assertCurrent()
          return answer
        },
      )
    } catch {
      throw new FreeToolAccessUnavailableError()
    }
  }
  async assertSubject(context: CurrentLearningActorContext, window: FreeToolAccessReadWindow) {
    await this.run(context, window, async () => {
      window.assertCurrent()
    })
  }
  read(
    context: CurrentLearningActorContext,
    selection: FreeToolSelection,
    window: FreeToolAccessReadWindow,
  ): Promise<FreeToolAccessFacts> {
    return this.run(context, window, async (tx, budget, creation) => {
      return readFreeToolAccessFactsOn(
        tx,
        creation,
        selection,
        window,
        budget,
        readActiveEntitlements,
      )
    })
  }
}
