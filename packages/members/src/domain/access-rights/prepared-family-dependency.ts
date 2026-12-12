import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { FamilyDependencyFacts } from '@sistemazero/core/family-continuity'
import type {
  FamilyDependencyAllocationCandidate,
  FamilyDependencySource,
} from '../ports/family-dependency-facts.port'
import {
  FamilyDependencyUnavailableError,
  FamilyDependentIneligibleError,
} from './family-dependency.errors'
import { FamilyDependencySnapshot } from './family-dependency-snapshot'

/** Prova efêmera da operação; não integra comando, hash, recibo ou autorização de acompanhamento. */
export class PreparedFamilyDependency {
  private readonly facts: FamilyDependencySnapshot
  readonly #candidates: readonly FamilyDependencyAllocationCandidate[]

  constructor(
    private readonly source: FamilyDependencySource,
    private readonly window: AuthorityWindowClock,
    facts: FamilyDependencyFacts | null,
    candidates: readonly FamilyDependencyAllocationCandidate[] = [],
  ) {
    this.facts = new FamilyDependencySnapshot(window, facts)
    this.#candidates = Object.freeze(candidates.map((candidate) => Object.freeze({ ...candidate })))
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
  get reconciliationCandidates() {
    this.assertCurrent()
    return this.#candidates
  }

  /** Only the captured source/allocation revision may consume this operation's Auth fact. */
  reconciliation(source: FamilyDependencySource, row: FamilyDependencyAllocationCandidate) {
    this.assertCurrent()
    if (source.kind !== this.source.kind || source.id !== this.source.id)
      throw new FamilyDependencyUnavailableError()
    const candidate = this.#candidates.find(
      (candidate) => candidate.allocationId === row.allocationId,
    )
    if (
      !candidate ||
      candidate.allocationVersion !== row.allocationVersion ||
      candidate.sourceVersion !== row.sourceVersion ||
      candidate.hintVersion !== row.hintVersion ||
      candidate.profileId !== row.profileId ||
      candidate.familyId !== row.familyId ||
      candidate.startsAt !== row.startsAt
    )
      return undefined
    const fact = this.facts.fact(row.profileId)
    return fact
  }

  /** Só chamar depois de conferir, sob a trava, a compra do catálogo digital familiar atual. */
  allocation(
    source: FamilyDependencySource,
    profileId: string,
    familyId: string,
    minimumAgeVersion: number,
  ) {
    const now = this.window.current()
    if (source.kind !== this.source.kind || source.id !== this.source.id)
      throw new FamilyDependencyUnavailableError()
    const record = this.facts.fact(profileId)
    // A fonte pode ter mudado desde a pré-leitura: ausência de prova nunca vira isenção.
    if (!record) throw new FamilyDependencyUnavailableError()
    if (
      !Number.isSafeInteger(minimumAgeVersion) ||
      minimumAgeVersion < 0 ||
      (record.state === 'known' && record.profileAgeVersion < minimumAgeVersion)
    )
      throw new FamilyDependencyUnavailableError()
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
