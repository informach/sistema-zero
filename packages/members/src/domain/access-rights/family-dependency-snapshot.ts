import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { FamilyDependencyFacts } from '@sistemazero/core/family-continuity'
import type { FamilyDependencyLicense } from './access-facts'

/** Fatos efêmeros de uma única operação; nunca é cache ou comando aceito do navegador. */
export class FamilyDependencySnapshot {
  private readonly records: ReadonlyMap<string, Readonly<FamilyDependencyFacts['records'][number]>>

  constructor(
    private readonly window: AuthorityWindowClock,
    facts: FamilyDependencyFacts | null,
  ) {
    if (facts) window.narrow(facts.validUntil)
    this.records = new Map(
      facts?.records.map((record) => [record.profileId, Object.freeze({ ...record })]),
    )
  }

  get size() {
    return this.records.size
  }

  fact(profileId: string) {
    this.window.current()
    return this.records.get(profileId)
  }

  license(profileId: string): FamilyDependencyLicense {
    const record = this.fact(profileId)
    return record?.state === 'known'
      ? Object.freeze({ ...record, window: this.window.snapshot() })
      : Object.freeze({ state: 'unavailable' })
  }

  assertCurrent() {
    return this.window.current()
  }
  remainingMs() {
    return this.window.remainingMs()
  }
}
