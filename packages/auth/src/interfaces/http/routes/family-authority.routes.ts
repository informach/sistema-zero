import { ValidationError } from '@sistemazero/core/errors'
import {
  type FamilyAuthorityDecision,
  type FamilyAuthorityRequest,
  FamilyAuthorityRequestSchema,
  type FamilyCommerceAuthorityRequest,
  FamilyCommerceAuthorityRequestSchema,
  type FamilyCommerceAuthorityResult,
  type LegacyFamilyBridge,
  type LegacyFamilyBridgeRequest,
  LegacyFamilyBridgeRequestSchema,
} from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import { requireInternalToken } from '../internal-auth'

/**
 * D2, somente S2S: autoridade familiar atual (gestão/cobrança). A borda pública nunca aceita um
 * ator adulto no corpo; o consumidor (Members/Funnel) envia o ator que o Gateway atestou.
 */
export function familyAuthorityRoutes(deps: {
  authority: {
    authorize(request: FamilyAuthorityRequest, now: Date): Promise<FamilyAuthorityDecision>
  }
  clock: () => Date
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/auth/internal/family-authority',
    async ({ body, headers, set }) => {
      if (!deps.internalToken || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      return deps.authority.authorize(body, deps.clock())
    },
    { body: FamilyAuthorityRequestSchema.unwrap() },
  )
}

/** Autoridade familiar do comércio (P1-05), somente S2S: o Gateway libera só o consumidor funnel. */
export function familyCommerceAuthorityRoutes(deps: {
  authority: {
    answer(
      request: FamilyCommerceAuthorityRequest,
      now: Date,
    ): Promise<FamilyCommerceAuthorityResult>
  }
  clock: () => Date
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/auth/internal/family-commerce-authority',
    async ({ body, headers, set }) => {
      if (
        !deps.internalToken ||
        headers.authorization ||
        Object.keys(headers).some((name) => name.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      const request = FamilyCommerceAuthorityRequestSchema.safeParse(body)
      if (!request.success) throw new ValidationError('Pedido familiar inválido.')
      return deps.authority.answer(request.data, deps.clock())
    },
  )
}

/** D3, somente S2S (Members direto, sem Gateway): ponte perfil → família → conta antiga. */
export function legacyFamilyBridgeRoutes(deps: {
  bridge: { read(request: LegacyFamilyBridgeRequest): Promise<LegacyFamilyBridge> }
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/auth/internal/legacy-family-bridge',
    async ({ body, headers, set }) => {
      if (!deps.internalToken || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      const request = LegacyFamilyBridgeRequestSchema.safeParse(body)
      if (!request.success) throw new ValidationError('Pedido da ponte familiar inválido.')
      return deps.bridge.read(request.data)
    },
  )
}
