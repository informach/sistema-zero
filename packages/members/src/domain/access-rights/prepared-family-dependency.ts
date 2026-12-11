import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { FamilyDependencyFacts } from '@sistemazero/core/family-continuity'
import type { FamilyDependencySource } from '../ports/family-dependency-facts.port'
import {
  FamilyDependencyUnavailableError,
  FamilyDependentIneligibleError,
} from './family-dependency.errors'

/** Prova efêmera da operação; não integra comando, hash, recibo ou autorização de acompanhamento. */
export class PreparedFamilyDependency {
  private readonly records: ReadonlyMap<string, FamilyDependencyFacts['records'][number]>

  constructor(
    private readonly source: FamilyDependencySource,
    private readonly window: AuthorityWindowClock,
    facts: FamilyDependencyFacts | null,
  ) {
    this.records = new Map(facts?.records.map((record) => [record.profileId, record]))
  }

  assertCurrent() {
    return this.window.current()
  }

  get checkedAt() {
    return this.window.checkedAt
  }

  get required() {
    return this.records.size > 0
  }

  get validUntil() {
    return this.window.validUntil
  }

  remainingMs() {
    return this.window.remainingMs()
  }

  /** Só chamar depois de conferir, sob a trava, a compra do catálogo digital familiar atual. */
  allocation(source: FamilyDependencySource, profileId: string, familyId: string) {
    const now = this.window.current()
    if (source.kind !== this.source.kind || source.id !== this.source.id)
      throw new FamilyDependencyUnavailableError()
    const record = this.records.get(profileId)
    // A fonte pode ter mudado desde a pré-leitura: ausência de prova nunca vira isenção.
    if (!record) throw new FamilyDependencyUnavailableError()
    if (
      record.state !== 'known' ||
      record.familyId !== familyId ||
      Date.parse(record.dependentUntil) <= now.getTime()
    )
      throw new FamilyDependentIneligibleError()
    this.window.narrow(record.dependentUntil)
    return {
      familyDependentUntil: new Date(record.dependentUntil),
      familyDependencyAgeVersion: record.profileAgeVersion,
    }
  }
}
