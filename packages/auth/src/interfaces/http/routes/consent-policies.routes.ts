import { CONSENT_POLICY_WITHDRAW_REASONS, CONSENT_PURPOSES } from '@sistemazero/core/consents'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN, IdentityUuidSchema } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { ConsentPolicyService } from '../../../application/consents/consent-policy.service'
import { resolveGatewayActor } from '../auth'
import { requireInternalToken } from '../internal-auth'

/** Não aceitar operador, aprovação ou hash calculado pelo cliente como prova de autoria. */
export function consentPoliciesRoutes(deps: {
  service: ConsentPolicyService
  internalToken: string | undefined
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN }),
    kind = t.Union([t.Literal('platform'), t.Literal('workshop_session'), t.Literal('institution')])
  const operator = (headers: Record<string, string | undefined>) => {
    if (!deps.internalToken) throw new UnauthorizedError('Origem interna inválida.')
    requireInternalToken(headers, deps.internalToken)
    const actor = resolveGatewayActor(headers)
    if (actor?.status !== 'active') throw new UnauthorizedError('Sessão inválida.')
    if (
      !['admin', 'superadmin'].includes(actor.role) ||
      headers['x-auth-account-id'] ||
      headers['x-auth-kids-context'] ||
      headers['x-auth-impersonator-id'] ||
      headers['x-auth-desktop-device-id']
    )
      throw new ForbiddenError('Use sua conta de gestão no painel administrativo.')
    const userId = IdentityUuidSchema.safeParse(actor.id)
    if (!userId.success) throw new UnauthorizedError('Sessão inválida.')
    return userId.data
  }
  return new Elysia()
    .get(
      '/auth/admin/consent-policies',
      ({ headers, query, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.list(operator(headers), {
          limit: query.limit ?? 25,
          after: query.after ?? null,
          ...(query.purpose ? { purpose: query.purpose } : {}),
          ...(query.contextKind ? { contextKind: query.contextKind } : {}),
        })
      },
      {
        query: t.Object({
          limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, multipleOf: 1 })),
          after: t.Optional(id),
          purpose: t.Optional(t.Union(CONSENT_PURPOSES.map((value) => t.Literal(value)))),
          contextKind: t.Optional(kind),
        }),
      },
    )
    .post(
      '/auth/admin/consent-policies',
      async ({ headers, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const result = await deps.service.createDraft(operator(headers), body)
        set.status = 201
        return result
      },
      {
        body: t.Object(
          {
            requestId: id,
            purpose: t.Union(CONSENT_PURPOSES.map((value) => t.Literal(value))),
            contextKind: kind,
            policyVersion: t.String({ minLength: 1, maxLength: 100 }),
            textVersion: t.String({ minLength: 1, maxLength: 100 }),
            textBody: t.String({ minLength: 1, maxLength: 20_000 }),
            // "O que mudou nesta versão" (Realizador, 12/12/2026): opcional, fora do hash do texto.
            changeSummary: t.Optional(t.Union([t.String({ maxLength: 1_200 }), t.Null()])),
          },
          { additionalProperties: false },
        ),
      },
    )
    .get(
      '/auth/admin/consent-policies/:policyId',
      ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.inspect(operator(headers), params.policyId)
      },
      { params: t.Object({ policyId: id }) },
    )
    .post(
      '/auth/admin/consent-policies/:policyId/publish',
      ({ headers, params, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.publish(operator(headers), { ...body, policyId: params.policyId })
      },
      {
        params: t.Object({ policyId: id }),
        body: t.Object(
          {
            requestId: id,
            expectedCurrentPolicyId: t.Union([id, t.Null()]),
            textSha256: t.String({ pattern: '^[0-9a-f]{64}$' }),
            reviewed: t.Literal(true),
          },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/auth/admin/consent-policies/:policyId/withdraw',
      ({ headers, params, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.withdraw(operator(headers), { ...body, policyId: params.policyId })
      },
      {
        params: t.Object({ policyId: id }),
        body: t.Object(
          {
            requestId: id,
            textSha256: t.String({ pattern: '^[0-9a-f]{64}$' }),
            reason: t.Union(CONSENT_POLICY_WITHDRAW_REASONS.map((value) => t.Literal(value))),
          },
          { additionalProperties: false },
        ),
      },
    )
}
