import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  type FamilyDependencyFactsRequest,
  FamilyDependencyFactsSchema,
} from '@sistemazero/core/family-continuity'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import type { FamilyDependencyFactsReader } from '../../domain/ports/family-dependency-facts.port'

/** Transporte corrente compartilhado pela admissão e leitura, sempre antes das travas SQL. */
export async function readFamilyDependencyFacts(
  reader: FamilyDependencyFactsReader,
  request: FamilyDependencyFactsRequest,
  window: AuthorityWindowClock,
) {
  try {
    window.current()
    const facts = FamilyDependencyFactsSchema.parse(
      await reader.read(request, AbortSignal.timeout(window.remainingMs())),
    )
    if (canonicalJson(facts.request) !== canonicalJson(request))
      throw new FamilyDependencyUnavailableError()
    window.narrow(facts.validUntil)
    window.current()
    return facts
  } catch {
    throw new FamilyDependencyUnavailableError()
  }
}
