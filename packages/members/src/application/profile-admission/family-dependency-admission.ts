import { GrantSourceSchema } from '@sistemazero/core/access-rights'
import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  FamilyDependencyFactsRequestSchema,
  FamilyDependencyFactsSchema,
} from '@sistemazero/core/family-continuity'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import { PreparedFamilyDependency } from '../../domain/access-rights/prepared-family-dependency'
import type {
  FamilyDependencyFactsReader,
  FamilyDependencySource,
  FamilyDependencySourceReader,
} from '../../domain/ports/family-dependency-facts.port'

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

  async prepare(
    sourceInput: FamilyDependencySource,
    profileIds: readonly string[],
    inheritedWindow?: AuthorityWindowClock,
  ) {
    const source = SourceSchema.parse({ kind: sourceInput.kind, id: sourceInput.id })
    const window =
      inheritedWindow ??
      createAuthorityWindow({
        clock: this.deps.clock,
        unavailable: () => new FamilyDependencyUnavailableError(),
      })
    const request = FamilyDependencyFactsRequestSchema.parse({
      purpose: 'family_dependency_facts_v1',
      profileIds,
      window: window.snapshot(),
    })
    window.current()
    const required = await this.deps.sources.requiresDependency(source, window)
    window.current()
    if (!required) return new PreparedFamilyDependency(source, window, null)
    try {
      const facts = FamilyDependencyFactsSchema.parse(
        await this.deps.facts.read(request, AbortSignal.timeout(window.remainingMs())),
      )
      if (canonicalJson(facts.request) !== canonicalJson(request))
        throw new FamilyDependencyUnavailableError()
      window.narrow(facts.validUntil)
      return new PreparedFamilyDependency(source, window, facts)
    } catch {
      throw new FamilyDependencyUnavailableError()
    }
  }
}
