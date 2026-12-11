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

  prepare(
    sourceInput: FamilyDependencySource,
    profileIds: readonly string[],
    inheritedWindow?: AuthorityWindowClock,
  ) {
    return this.capture(sourceInput, profileIds, inheritedWindow, (source, window) =>
      this.deps.sources.requiresDependency(source, window),
    )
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
    const request = FamilyDependencyFactsRequestSchema.parse({
      purpose: 'family_dependency_facts_v1',
      profileIds,
      window: window.snapshot(),
    })
    window.current()
    const required = await requiredFor(source, window)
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
