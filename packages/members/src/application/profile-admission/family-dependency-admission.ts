import { GrantSourceSchema } from '@sistemazero/core/access-rights'
import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
import { FamilyDependencyFactsRequestSchema } from '@sistemazero/core/family-continuity'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import { FAMILY_DEPENDENCY_RECONCILIATION_BATCH } from '../../domain/access-rights/family-dependency-policy'
import { PreparedFamilyDependency } from '../../domain/access-rights/prepared-family-dependency'
import type {
  FamilyDependencyFactsReader,
  FamilyDependencySource,
  FamilyDependencySourceReader,
} from '../../domain/ports/family-dependency-facts.port'
import { readFamilyDependencyFacts } from './read-family-dependency-facts'

const SourceSchema = GrantSourceSchema.omit({ version: true })

/** A consulta ao Auth termina antes de abrir a transação comercial. */
export class FamilyDependencyAdmission {
  constructor(
    private readonly deps: {
      sources: FamilyDependencySourceReader
      facts: FamilyDependencyFactsReader
      clock: () => Date
    },
  ) {}

  prepare(
    sourceInput: FamilyDependencySource,
    profileIds: readonly string[],
    inheritedWindow?: AuthorityWindowClock,
  ) {
    return this.capture(sourceInput, profileIds, inheritedWindow, (source, window) =>
      this.deps.sources.requiresDependency(source, window),
    )
  }

  /** Background reconciliation has no new beneficiary; only the bounded existing candidates. */
  prepareExisting(
    source: FamilyDependencySource,
    priorityProfileIds: readonly string[] = [],
    window?: AuthorityWindowClock,
  ) {
    return this.prepare(source, priorityProfileIds, window)
  }

  /** Nova fonte do mesmo pedido: o plano comercial confiável ainda será revalidado sob trava. */
  prepareRequired(
    source: FamilyDependencySource,
    profileIds: readonly string[],
    window?: AuthorityWindowClock,
  ) {
    return this.capture(source, profileIds, window, async () => true)
  }

  /** A extra herda o catálogo da base existente, mas a prova pertence à nova fonte da extra. */
  prepareInherited(
    source: FamilyDependencySource,
    base: FamilyDependencySource,
    profileIds: readonly string[],
    window?: AuthorityWindowClock,
  ) {
    const origin = SourceSchema.parse({ kind: base.kind, id: base.id })
    return this.capture(source, profileIds, window, (_source, inherited) =>
      this.deps.sources.requiresDependency(origin, inherited),
    )
  }

  private async capture(
    sourceInput: FamilyDependencySource,
    profileIds: readonly string[],
    inheritedWindow: AuthorityWindowClock | undefined,
    requiredFor: (source: FamilyDependencySource, window: AuthorityWindowClock) => Promise<boolean>,
  ) {
    const source = SourceSchema.parse({ kind: sourceInput.kind, id: sourceInput.id })
    const window =
      inheritedWindow ??
      createAuthorityWindow({
        clock: this.deps.clock,
        unavailable: () => new FamilyDependencyUnavailableError(),
      })
    const selected = profileIds.length
      ? FamilyDependencyFactsRequestSchema.shape.profileIds.parse(profileIds)
      : []
    window.current()
    const required = await requiredFor(source, window)
    window.current()
    if (!required) return new PreparedFamilyDependency(source, window, null)
    const limit = FAMILY_DEPENDENCY_RECONCILIATION_BATCH
    const potential = await this.deps.sources.allocationCandidates(source, window, limit, selected)
    window.current()
    if (
      potential.length > limit ||
      new Set(potential.map((candidate) => candidate.allocationId)).size !== potential.length
    )
      throw new FamilyDependencyUnavailableError()
    const ids = new Set(selected)
    const candidates = potential.filter((candidate) => {
      if (!ids.has(candidate.profileId) && ids.size >= 100) return false
      ids.add(candidate.profileId)
      return true
    })
    if (ids.size === 0) return new PreparedFamilyDependency(source, window, null)
    const request = FamilyDependencyFactsRequestSchema.parse({
      purpose: 'family_dependency_facts_v1',
      profileIds: [...ids],
      window: window.snapshot(),
    })
    const facts = await readFamilyDependencyFacts(this.deps.facts, request, window)
    return new PreparedFamilyDependency(source, window, facts, candidates)
  }
}
