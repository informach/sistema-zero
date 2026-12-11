import {
  FamilyCommerceCoverageRequestSchema,
  FamilyCommerceCoverageResultSchema,
  isCurrentFamilyCommerceProof,
} from '@sistemazero/core/family-commerce'
import {
  FAMILY_COMMERCE_AUTHORITY_WINDOW_MS,
  type FamilyCommerceAuthorityRequest,
  FamilyCommerceAuthorityRequestSchema,
  FamilyCommerceAuthorityResultSchema,
} from '@sistemazero/core/family-identity'
import type { GatewayClient } from '../../lib/gateway-client'
import {
  type FamilyAuthority,
  FamilyOrderConflictError,
  OrderDependencyUnavailableError,
} from './ports'
import type { FamilyRenewalDirectorySource } from './renewal'
import type { FamilyBillingRecipientSource, FamilyRenewalFamilySource } from './renewal-authority'

function familyCommerceScopeReader(gateway: GatewayClient, clock: () => Date) {
  return async (input: FamilyCommerceAuthorityRequest) => {
    const request = FamilyCommerceAuthorityRequestSchema.parse(input),
      startedAt = clock()
    const response = await gateway.postSigned('/auth/internal/family-commerce-authority', request)
    const parsed =
      response.status === 200 ? FamilyCommerceAuthorityResultSchema.safeParse(response.body) : null
    if (
      !parsed?.success ||
      (parsed.data.op !== 'checkout_scope' &&
        parsed.data.op !== 'selection_scope' &&
        parsed.data.op !== 'course_credit_scope' &&
        parsed.data.op !== 'billing_directory' &&
        parsed.data.op !== 'billing_recipients') ||
      parsed.data.op !== request.op ||
      !isCurrentFamilyCommerceProof(parsed.data, startedAt, clock()) ||
      ('accountId' in request
        ? !('accountId' in parsed.data) || parsed.data.accountId !== request.accountId
        : 'accountId' in parsed.data)
    )
      throw new OrderDependencyUnavailableError(
        'P1-02',
        'Não foi possível conferir a autoridade familiar atual.',
      )
    const result = parsed.data
    const assertCurrent = () => {
      if (!isCurrentFamilyCommerceProof(result, startedAt, clock()))
        throw new OrderDependencyUnavailableError(
          'P1-02',
          'A conferência de autoridade familiar venceu antes do efeito.',
        )
    }
    return {
      result,
      assertCurrent,
      remainingMs() {
        assertCurrent()
        const now = clock().getTime()
        return Math.max(
          1,
          Math.floor(
            Math.min(
              Date.parse(result.validUntil) - now,
              FAMILY_COMMERCE_AUTHORITY_WINDOW_MS - (now - startedAt.getTime()),
            ),
          ),
        )
      },
    }
  }
}

/** Não promove resposta ausente, perfil estrangeiro ou leitura vencida a autoridade/cobertura. */
export function gatewayFamilyAuthority(
  gateway: GatewayClient,
  clock: () => Date = () => new Date(),
): FamilyAuthority {
  const read = familyCommerceScopeReader(gateway, clock)
  return {
    async buyerFamily(accountId, familyId) {
      const { result, assertCurrent, remainingMs } = await read({
        op: 'checkout_scope',
        accountId,
        ...(familyId ? { familyId } : {}),
      })
      if (result.op !== 'checkout_scope')
        throw new OrderDependencyUnavailableError('P1-02', 'Resposta familiar divergente.')
      if (familyId && result.family?.familyId !== familyId)
        throw new FamilyOrderConflictError('A conta não administra a cobrança desta família.')
      if (!result.family)
        throw new FamilyOrderConflictError(
          'A conta não administra a cobrança de uma família ativa.',
        )
      return { familyId: result.family.familyId, assertCurrent, remainingMs }
    },
    async canSelectProfiles(accountId, familyId, profileIds) {
      const { result } = await read({ op: 'selection_scope', accountId, familyId, profileIds })
      if (
        result.op !== 'selection_scope' ||
        result.familyId !== familyId ||
        JSON.stringify(result.profileIds) !== JSON.stringify(profileIds)
      )
        throw new OrderDependencyUnavailableError('P1-02', 'Resposta de seleção divergente.')
      return result.allowed
    },
    async coverage(input) {
      const request = FamilyCommerceCoverageRequestSchema.parse(input),
        startedAt = clock()
      const response = await gateway.postSigned('/members/internal/commerce/coverage', request)
      const parsed =
        response.status === 200 ? FamilyCommerceCoverageResultSchema.safeParse(response.body) : null
      if (
        !parsed?.success ||
        parsed.data.accountId !== request.accountId ||
        parsed.data.familyId !== request.familyId ||
        JSON.stringify([...parsed.data.libraries].sort()) !==
          JSON.stringify([...request.libraries].sort()) ||
        !isCurrentFamilyCommerceProof(parsed.data, startedAt, clock())
      )
        throw new OrderDependencyUnavailableError(
          'members',
          'Não foi possível conferir integralmente a cobertura desta família.',
        )
      return parsed.data.coverage
    },
    async courseCreditAdults(accountId, familyId) {
      const { result } = await read({ op: 'course_credit_scope', accountId, familyId })
      if (result.op !== 'course_credit_scope' || result.familyId !== familyId)
        throw new OrderDependencyUnavailableError('P1-02', 'Resposta dos adultos divergente.')
      return result.family?.adultAccountIds ?? null
    },
  }
}

/** The existing current billing scope also identifies the two notice recipients. */
export function gatewayFamilyRenewalFamilySource(
  gateway: GatewayClient,
  clock: () => Date = () => new Date(),
): FamilyRenewalFamilySource {
  const read = familyCommerceScopeReader(gateway, clock)
  return {
    async capture(accountId, familyId) {
      const proof = await read({ op: 'course_credit_scope', accountId, familyId })
      if (proof.result.op !== 'course_credit_scope' || proof.result.familyId !== familyId)
        throw new OrderDependencyUnavailableError('P1-02', 'Resposta familiar divergente.')
      if (!proof.result.family)
        throw new FamilyOrderConflictError('A conta não administra a cobrança desta família.')
      return {
        familyId,
        adultAccountIds: proof.result.family.adultAccountIds,
        assertCurrent: proof.assertCurrent,
        remainingMs: proof.remainingMs,
      }
    },
  }
}

export function gatewayFamilyBillingRecipientSource(
  gateway: GatewayClient,
  clock: () => Date = () => new Date(),
): FamilyBillingRecipientSource {
  const read = familyCommerceScopeReader(gateway, clock)
  return {
    async capture(familyId) {
      const proof = await read({ op: 'billing_recipients', familyId })
      if (proof.result.op !== 'billing_recipients' || proof.result.familyId !== familyId)
        throw new OrderDependencyUnavailableError('P1-02', 'Destinatários familiares divergentes.')
      return {
        familyId,
        adultAccountIds: proof.result.adultAccountIds,
        assertCurrent: proof.assertCurrent,
        remainingMs: proof.remainingMs,
      }
    },
  }
}

export function gatewayFamilyRenewalDirectorySource(
  gateway: GatewayClient,
  clock: () => Date = () => new Date(),
): FamilyRenewalDirectorySource {
  const read = familyCommerceScopeReader(gateway, clock)
  return {
    async read(accountId, input, account) {
      account.assertAccount(accountId)
      const proof = await read({ op: 'billing_directory', accountId, ...input })
      account.restrictBy(proof)
      const result = proof.result
      const cursor = input.cursor
      if (
        result.op !== 'billing_directory' ||
        result.families.length > input.limit ||
        (cursor && result.families.some((family) => family.familyId <= cursor)) ||
        (result.nextCursor !== null && result.nextCursor !== result.families.at(-1)?.familyId)
      )
        throw new OrderDependencyUnavailableError(
          'P1-02',
          'Diretório financeiro familiar divergente.',
        )
      account.assertAccount(accountId)
      return { families: result.families, nextCursor: result.nextCursor }
    },
  }
}
