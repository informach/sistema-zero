import { type AuthorityWindowClock, AuthorityWindowSchema } from '@sistemazero/core/contracts'
import {
  type FamilyDependencyFact,
  FamilyDependencyFactSchema,
  type FamilyDependencyFacts,
} from '@sistemazero/core/family-continuity'
import type { FamilyDependencyLicense } from './access-facts'
import { FamilyDependencyUnavailableError } from './family-dependency.errors'

type FinancialRecords = Pick<FamilyDependencyFacts, 'records' | 'checkedAt' | 'validUntil'>
type FinancialProfileRecord = Pick<FinancialRecords, 'checkedAt' | 'validUntil'> &
  Readonly<{
    familyDependency?: FamilyDependencyFact
  }>
/** A bound view of the source's existing physical clock, including its remaining SQL budget. */
export type FamilyDependencyWindow = Pick<
  AuthorityWindowClock,
  'current' | 'narrow' | 'snapshot' | 'remainingMs'
>

/** Fatos efêmeros de uma única operação; nunca é cache ou comando aceito do navegador. */
export class FamilyDependencySnapshot {
  private readonly records: ReadonlyMap<string, Readonly<FamilyDependencyFacts['records'][number]>>

  /** Aggregate already observed licenses without replacing their physical operation clock. */
  static fromLicenses(
    window: FamilyDependencyWindow,
    licenses: readonly (FamilyDependencyLicense | null)[],
  ) {
    const known = licenses.filter((license) => license?.state === 'known')
    if (!known.length) return undefined
    return new FamilyDependencySnapshot(window, {
      checkedAt: new Date(
        Math.max(...known.map((license) => Date.parse(license.window.checkedAt))),
      ).toISOString(),
      validUntil: new Date(
        Math.min(...known.map((license) => Date.parse(license.window.validUntil))),
      ).toISOString(),
      records: known.map(({ window: _window, ...record }) => record),
    })
  }

  constructor(
    private readonly window: FamilyDependencyWindow,
    facts: FinancialRecords | FinancialProfileRecord | null,
  ) {
    if (facts) {
      const valid = AuthorityWindowSchema.safeParse({
        checkedAt: facts.checkedAt,
        validUntil: facts.validUntil,
      })
      if (!valid.success || Date.parse(facts.checkedAt) > window.current().getTime())
        throw new FamilyDependencyUnavailableError()
      window.narrow(facts.validUntil)
    }
    const records = facts
      ? 'records' in facts
        ? facts.records
        : facts.familyDependency
          ? [facts.familyDependency]
          : []
      : []
    const captured = new Map<string, Readonly<FamilyDependencyFacts['records'][number]>>()
    for (const value of records) {
      const record = FamilyDependencyFactSchema.parse(value),
        previous = captured.get(record.profileId)
      if (previous && JSON.stringify(previous) !== JSON.stringify(record))
        throw new FamilyDependencyUnavailableError()
      captured.set(record.profileId, Object.freeze({ ...record }))
    }
    this.records = captured
  }

  get size() {
    return this.records.size
  }

  fact(profileId: string) {
    this.window.current()
    return this.records.get(profileId)
  }

  /** Prepared source records for one batched SQL projection, under the same physical window. */
  knownFacts() {
    this.window.current()
    return [...this.records.values()].filter((record) => record.state === 'known')
  }

  license(profileId: string, minimumAgeVersion = 0): FamilyDependencyLicense {
    if (!Number.isSafeInteger(minimumAgeVersion) || minimumAgeVersion < 0)
      throw new FamilyDependencyUnavailableError()
    const record = this.fact(profileId)
    return record?.state === 'known' && record.profileAgeVersion >= minimumAgeVersion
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
