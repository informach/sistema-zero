import { createAuthorityWindow } from '@sistemazero/core/contracts'
import {
  FamilyCommerceCoverageRequestSchema,
  FamilyCommerceCoverageResultSchema,
  isCurrentFamilyCommerceProof,
} from '@sistemazero/core/family-commerce'
import { ForbiddenError } from '@sistemazero/core/http'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import type { FamilyDependencySnapshot } from '../../domain/access-rights/family-dependency-snapshot'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { CurrentFamilyDependencyReader } from '../../domain/ports/current-family-dependency.port'
import type { FamilyCommerceAuthorityReader } from '../../domain/ports/family-commerce-authority.port'
import type { FamilyCommerceCoverageReader } from '../../domain/ports/family-commerce-coverage.port'

/** Cobertura de compra; não concede guarda, licença nem ação de estudo. */
export class FamilyCommerceCoverageService {
  constructor(
    private readonly deps: {
      authority: FamilyCommerceAuthorityReader | undefined
      reader: FamilyCommerceCoverageReader
      clock: () => Date
      dependency?: CurrentFamilyDependencyReader
    },
  ) {}
  async read(input: unknown) {
    const request = FamilyCommerceCoverageRequestSchema.parse(input)
    const window = createAuthorityWindow({
      clock: this.deps.clock,
      unavailable: () => new ParentAuthorityUnavailableError(),
    })
    const startedAt = window.current()
    if (!this.deps.authority) throw new ParentAuthorityUnavailableError()
    const scope = await this.deps.authority.checkoutScope(request.accountId, request.familyId)
    window.narrow(scope.validUntil)
    const assertCurrent = () => {
      window.current()
      if (
        scope.accountId !== request.accountId ||
        !isCurrentFamilyCommerceProof(scope, startedAt, this.deps.clock())
      )
        throw new ParentAuthorityUnavailableError()
    }
    assertCurrent()
    if (!scope.family || scope.family.familyId !== request.familyId)
      throw new ForbiddenError('A conta não administra a cobrança desta família.')
    const profileIds = await this.deps.reader.financialProfiles(scope.family, window)
    let dependency: FamilyDependencySnapshot | undefined
    if (profileIds.length && this.deps.dependency) {
      try {
        dependency = await this.deps.dependency.prepare(profileIds, window)
      } catch (cause) {
        if (!(cause instanceof FamilyDependencyUnavailableError)) throw cause
        window.current()
      }
    }
    const coverage = await this.deps.reader.read(
      scope.family,
      startedAt,
      assertCurrent,
      request.libraries,
      { window, dependency },
    )
    assertCurrent()
    const result = FamilyCommerceCoverageResultSchema.parse({
      ...request,
      checkedAt: startedAt.toISOString(),
      validUntil: window.validUntil,
      coverage,
    })
    window.current()
    return result
  }
}
