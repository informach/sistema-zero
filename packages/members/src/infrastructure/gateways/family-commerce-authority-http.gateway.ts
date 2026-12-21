import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import {
  type FamilyCommerceAuthorityRequest,
  FamilyCommerceAuthorityRequestSchema,
  FamilyCommerceAuthorityResultSchema,
} from '@sistemazero/core/family-identity'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type {
  AdultCommunityAuthority,
  FamilyCommerceAuthorityReader,
} from '../../domain/ports/family-commerce-authority.port'

/** Auth privado; não entrega identidade de navegador nem guarda credenciais no resultado. */
export function createFamilyCommerceAuthorityHttpGateway(options: {
  baseUrl: string
  internalToken: string
  clock: () => Date
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): FamilyCommerceAuthorityReader & AdultCommunityAuthority {
  const read = async (input: FamilyCommerceAuthorityRequest) => {
    const request = FamilyCommerceAuthorityRequestSchema.parse(input),
      startedAt = options.clock()
    try {
      if (!options.internalToken) throw new Error('Origem não configurada.')
      const response = await (options.fetchImpl ?? fetch)(
        `${options.baseUrl.replace(/\/$/, '')}/auth/internal/family-commerce-authority`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(2_000),
          cache: 'no-store',
        },
      )
      if (response.status !== 200) throw new Error('Autoridade indisponível.')
      const result = FamilyCommerceAuthorityResultSchema.parse(await response.json())
      if (
        (result.op !== 'adult_community_scope' &&
          result.op !== 'checkout_scope' &&
          result.op !== 'selection_scope') ||
        !isCurrentFamilyCommerceProof(result, startedAt, options.clock()) ||
        result.accountId !== ('accountId' in request ? request.accountId : undefined)
      )
        throw new Error('Atestado divergente.')
      return result
    } catch {
      throw new ParentAuthorityUnavailableError()
    }
  }
  return {
    async adultCommunityScope(accountId) {
      const value = await read({ op: 'adult_community_scope', accountId })
      if (value.op !== 'adult_community_scope') throw new ParentAuthorityUnavailableError()
      return value
    },
    async checkoutScope(accountId, familyId) {
      const value = await read({
        op: 'checkout_scope',
        accountId,
        ...(familyId ? { familyId } : {}),
      })
      if (
        value.op !== 'checkout_scope' ||
        (familyId && value.family && value.family.familyId !== familyId)
      )
        throw new ParentAuthorityUnavailableError()
      return value
    },
    async selectionScope(accountId, familyId, profileIds) {
      const value = await read({ op: 'selection_scope', accountId, familyId, profileIds })
      if (
        value.op !== 'selection_scope' ||
        value.familyId !== familyId ||
        JSON.stringify(value.profileIds) !== JSON.stringify(profileIds)
      )
        throw new ParentAuthorityUnavailableError()
      return value
    },
  }
}
