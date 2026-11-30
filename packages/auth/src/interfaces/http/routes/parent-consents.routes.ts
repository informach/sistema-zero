import {
  CONSENT_CONTEXT_KINDS,
  CONSENT_PURPOSES,
  ConsentSelectionSchema,
  RecordConsentCommandSchema,
} from '@sistemazero/core/consents'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN, IdentityUuidSchema } from '@sistemazero/core/identity'
import { KIDS_IDENTITY_HEADERS } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import type { ConsentService } from '../../../application/consents/consent.service'
import { resolveGatewayActor, resolveGatewayKidsContext } from '../auth'
import { requireInternalToken } from '../internal-auth'

/** Sessão e guarda atuais são verificadas pelo repositório; nenhuma autoria vem do body. */
export function parentConsentsRoutes(deps: {
  service: Pick<ConsentService, 'review' | 'record'>
  internalToken: string | undefined
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  const commandFields = RecordConsentCommandSchema.unwrap().shape
  const purpose = t.Union(CONSENT_PURPOSES.map((value) => t.Literal(value)))
  function actor(headers: Record<string, string | undefined>) {
    if (!deps.internalToken) throw new UnauthorizedError('Origem interna inválida.')
    requireInternalToken(headers, deps.internalToken)
    const account = resolveGatewayActor(headers)
    if (account?.status !== 'active') throw new UnauthorizedError('Sessão inválida.')
    if (
      resolveGatewayKidsContext(headers)?.kind !== 'parent' ||
      headers['x-auth-account-id'] ||
      headers['x-auth-impersonator-id'] ||
      headers['x-auth-desktop-device-id']
    )
      throw new ForbiddenError('Use a sessão do responsável na área dos pais.')
    const sessionId = headers[KIDS_IDENTITY_HEADERS.sessionId]
    const user = IdentityUuidSchema.safeParse(account.id),
      session = IdentityUuidSchema.safeParse(sessionId)
    if (!user.success || !session.success) throw new UnauthorizedError('Sessão inválida.')
    return { userId: user.data, sessionId: session.data }
  }
  return new Elysia()
    .get(
      '/auth/profiles/:profileId/consents/review',
      async ({ params, query, headers, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const parent = actor(headers)
        // O discriminante e seu ID nunca têm valores implícitos.
        if ((query.contextKind === 'platform') !== (query.contextId === undefined))
          throw new ValidationError('Selecione a aplicação correta da autorização.')
        const selection = ConsentSelectionSchema.parse({
          profileId: params.profileId,
          purpose: query.purpose,
          context:
            query.contextKind === 'platform'
              ? { kind: 'platform' }
              : query.contextKind === 'workshop_session'
                ? { kind: 'workshop_session', sessionId: query.contextId }
                : { kind: 'institution', institutionId: query.contextId },
        })
        return deps.service.review(parent, selection)
      },
      {
        params: t.Object({ profileId: id }),
        query: t.Object(
          {
            purpose,
            contextKind: t.Union(CONSENT_CONTEXT_KINDS.map((value) => t.Literal(value))),
            contextId: t.Optional(id),
          },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/auth/profiles/:profileId/consents',
      async ({ params, body, headers, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const result = await deps.service.record(actor(headers), {
          ...body,
          profileId: params.profileId,
        })
        set.status = 201
        return result
      },
      {
        params: t.Object({ profileId: id }),
        body: z.strictObject({
          requestId: commandFields.requestId,
          purpose: commandFields.purpose,
          context: commandFields.context,
          decision: commandFields.decision,
          expectedSequence: commandFields.expectedSequence,
          replacesDecisionId: commandFields.replacesDecisionId,
          policyId: commandFields.policyId,
        }),
      },
    )
}
