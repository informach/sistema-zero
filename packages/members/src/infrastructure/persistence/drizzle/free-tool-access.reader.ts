import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { FreeToolAccessUnavailableError } from '../../../domain/creations/authorized-free-tool-context'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type {
  AdultCommunityAuthority,
  AdultCommunityScope,
} from '../../../domain/ports/family-commerce-authority.port'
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
    private readonly families?: AdultCommunityAuthority,
  ) {}
  private async run<T>(
    context: CurrentLearningActorContext,
    window: FreeToolAccessReadWindow,
    work: (tx: Tx, budget: () => Promise<void>, creation: LearningCreationContext) => Promise<T>,
    scope?: AdultCommunityScope,
  ): Promise<T> {
    try {
      window.assertCurrent()
      const creation = LearningCreationContext.capture(context, this.clock, scope)
      creation.restrictUntil(window.validUntil)
      return await withLearningStorageRead(
        this.db,
        creation.storage,
        this.clock,
        async (tx, _identity, originalBudget) => {
          const budget = async () => {
            window.assertCurrent()
            await originalBudget(
              new Date(
                Math.min(Date.parse(window.validUntil), Date.parse(context.validUntil)),
              ).toISOString(),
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
  async read(
    context: CurrentLearningActorContext,
    selection: FreeToolSelection,
    window: FreeToolAccessReadWindow,
  ): Promise<FreeToolAccessFacts> {
    const read = (scope?: AdultCommunityScope) =>
      this.run(
        context,
        window,
        async (tx, budget, creation) => {
          return readFreeToolAccessFactsOn(
            tx,
            creation,
            selection,
            window,
            budget,
            'read',
            readActiveEntitlements,
          )
        },
        scope,
      )
    const facts = await read()
    // Só consulta a família depois de fechar a leitura da licença individual.
    if (
      facts.licenseOwned ||
      context.kind !== 'adult_account' ||
      selection.catalogAudience !== 'adult' ||
      !this.families
    )
      return facts
    const start = new Date(window.assertCurrent())
    const proof = await this.families.adultCommunityScope(context.identity.accountId).catch(() => {
      throw new FreeToolAccessUnavailableError()
    })
    if (
      proof.accountId !== context.identity.accountId ||
      !isCurrentFamilyCommerceProof(proof, start, new Date(window.assertCurrent()))
    )
      throw new FreeToolAccessUnavailableError()
    if (!proof.familyIds.length) return facts
    const qualified = await read(proof)
    return qualified.licenseOwned ? { ...qualified, adultScope: proof } : qualified
  }
}
