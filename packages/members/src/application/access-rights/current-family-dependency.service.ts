import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
import { FamilyDependencyFactsRequestSchema } from '@sistemazero/core/family-continuity'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import { FamilyDependencySnapshot } from '../../domain/access-rights/family-dependency-snapshot'
import type { CurrentFamilyDependencyReader } from '../../domain/ports/current-family-dependency.port'
import type { FamilyDependencyFactsReader } from '../../domain/ports/family-dependency-facts.port'
import { readFamilyDependencyFacts } from '../profile-admission/read-family-dependency-facts'

export class CurrentFamilyDependencyService implements CurrentFamilyDependencyReader {
  constructor(private readonly deps: { facts: FamilyDependencyFactsReader; clock: () => Date }) {}

  async prepare(profileIds: readonly string[], inherited?: AuthorityWindowClock) {
    const window =
      inherited ??
      createAuthorityWindow({
        clock: this.deps.clock,
        unavailable: () => new FamilyDependencyUnavailableError(),
      })
    const request = FamilyDependencyFactsRequestSchema.parse({
      purpose: 'family_dependency_facts_v1',
      profileIds,
      window: window.snapshot(),
    })
    const facts = await readFamilyDependencyFacts(this.deps.facts, request, window)
    return new FamilyDependencySnapshot(window, facts)
  }
}
