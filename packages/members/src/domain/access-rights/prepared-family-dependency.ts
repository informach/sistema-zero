import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { FamilyDependencyFacts } from '@sistemazero/core/family-continuity'
import type { FamilyDependencySource } from '../ports/family-dependency-facts.port'
import {
  FamilyDependencyUnavailableError,
  FamilyDependentIneligibleError,
} from './family-dependency.errors'
import { FamilyDependencySnapshot } from './family-dependency-snapshot'

/** Prova efêmera da operação; não integra comando, hash, recibo ou autorização de acompanhamento. */
export class PreparedFamilyDependency {
  private readonly facts: FamilyDependencySnapshot

  constructor(
    private readonly source: FamilyDependencySource,
    private readonly window: AuthorityWindowClock,
    facts: FamilyDependencyFacts | null,
  ) {
    this.facts = new FamilyDependencySnapshot(window, facts)
  }

  assertCurrent() {
    return this.window.current()
  }

  get checkedAt() {
    return this.window.checkedAt
  }

  get required() {
    return this.facts.size > 0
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
    const record = this.facts.fact(profileId)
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
