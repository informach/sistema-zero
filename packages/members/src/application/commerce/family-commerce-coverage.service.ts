import {
  FamilyCommerceCoverageRequestSchema,
  FamilyCommerceCoverageResultSchema,
  isCurrentFamilyCommerceProof,
} from '@sistemazero/core/family-commerce'
import { ForbiddenError } from '@sistemazero/core/http'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { FamilyCommerceAuthorityReader } from '../../domain/ports/family-commerce-authority.port'
import type { FamilyCommerceCoverageReader } from '../../domain/ports/family-commerce-coverage.port'

/** Cobertura de compra; não concede guarda, licença nem ação de estudo. */
export class FamilyCommerceCoverageService {
  constructor(
    private readonly deps: {
      authority: FamilyCommerceAuthorityReader | undefined
      reader: FamilyCommerceCoverageReader
      clock: () => Date
    },
  ) {}
  async read(input: unknown) {
    const request = FamilyCommerceCoverageRequestSchema.parse(input),
      startedAt = this.deps.clock()
    if (!this.deps.authority) throw new ParentAuthorityUnavailableError()
    const scope = await this.deps.authority.checkoutScope(request.accountId, request.familyId)
    const assertCurrent = () => {
      if (
        scope.accountId !== request.accountId ||
        !isCurrentFamilyCommerceProof(scope, startedAt, this.deps.clock())
      )
        throw new ParentAuthorityUnavailableError()
    }
    assertCurrent()
    if (!scope.family || scope.family.familyId !== request.familyId)
      throw new ForbiddenError('A conta não administra a cobrança desta família.')
    const coverage = await this.deps.reader.read(
      scope.family,
      startedAt,
      assertCurrent,
      request.libraries,
    )
    assertCurrent()
    return FamilyCommerceCoverageResultSchema.parse({
      ...request,
      checkedAt: startedAt.toISOString(),
      validUntil: new Date(
        Math.min(startedAt.getTime() + 2_000, Date.parse(scope.validUntil)),
      ).toISOString(),
      coverage,
    })
  }
}
