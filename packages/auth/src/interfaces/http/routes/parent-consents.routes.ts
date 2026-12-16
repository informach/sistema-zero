import {
  CONSENT_CONTEXT_KINDS,
  CONSENT_PURPOSES,
  ConsentSelectionSchema,
  RecordConsentCommandSchema,
} from '@sistemazero/core/consents'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN, IdentityUuidSchema } from '@sistemazero/core/identity'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import type { ConsentService } from '../../../application/consents/consent.service'
import { resolveGatewayActor, resolveGatewayGuardianSession } from '../auth'
import { requireInternalToken } from '../internal-auth'

type ConsentHttpActor =
  | { kind: 'parent'; userId: string; sessionId: string }
  | { kind: 'support'; userId: string; impersonatorUserId: string }

/**
 * Sessão e guarda atuais são verificadas pelo repositório; nenhuma autoria vem do body.
 * O responsável chega pela sessão regular própria (a adulta do Kids saiu na camada 3 do corte).
 * O suporte (impersonação sem contexto Kids) só lê, recusa ou retira: nunca autoriza.
 */
export function parentConsentsRoutes(deps: {
  service: Pick<
    ConsentService,
    'review' | 'record' | 'reviewAsSupport' | 'recordAsSupport' | 'changes' | 'overview'
  >
  internalToken: string | undefined
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  const commandFields = RecordConsentCommandSchema.unwrap().shape
  const purpose = t.Union(CONSENT_PURPOSES.map((value) => t.Literal(value)))
  function actor(headers: Record<string, string | undefined>): ConsentHttpActor {
    if (!deps.internalToken) throw new UnauthorizedError('Origem interna inválida.')
    requireInternalToken(headers, deps.internalToken)
    const account = resolveGatewayActor(headers)
    if (account?.status !== 'active') throw new UnauthorizedError('Sessão inválida.')
    const impersonator = headers['x-auth-impersonator-id']
    if (impersonator !== undefined) {
      // A sessão de suporte é da conta inteira: perfil, Kids ou desktop não entram aqui. Qualquer
      // header `x-auth-kids-*` recusa (também o contexto `parent` antigo, que o Core não lê mais).
      if (
        Object.keys(headers).some((key) => key.toLowerCase().startsWith('x-auth-kids-')) ||
        headers['x-auth-account-id'] ||
        headers['x-auth-desktop-device-id'] ||
        headers[REGULAR_SESSION_HEADER]
      )
        throw new ForbiddenError('Use a sessão do responsável na área dos pais.')
      const user = IdentityUuidSchema.safeParse(account.id),
        operator = IdentityUuidSchema.safeParse(impersonator)
      if (!user.success || !operator.success || user.data === operator.data)
        throw new ForbiddenError('Use a sessão do responsável na área dos pais.')
      return { kind: 'support', userId: user.data, impersonatorUserId: operator.data }
    }
    // Portador único: a sessão regular própria; perfil, Kids e desktop nunca.
    const carrier = resolveGatewayGuardianSession(headers)
    if (!carrier) throw new ForbiddenError('Use a sessão do responsável na área dos pais.')
    const user = IdentityUuidSchema.safeParse(account.id),
      session = IdentityUuidSchema.safeParse(carrier.sessionId)
    if (!user.success || !session.success) throw new UnauthorizedError('Sessão inválida.')
    return { kind: 'parent', userId: user.data, sessionId: session.data }
  }
  return (
    new Elysia()
      // Realizador (12/12/2026): o "Precisa de você" do Família lista o que mudou de versão.
      .get(
        '/auth/profiles/:id/consents/changes',
        async ({ params, headers, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const author = actor(headers)
          if (author.kind !== 'parent')
            throw new ForbiddenError('Use a sessão do responsável na área dos pais.')
          return deps.service.changes(
            { userId: author.userId, sessionId: author.sessionId },
            params.id,
          )
        },
        { params: t.Object({ id }) },
      )
      // Mesa da família, lote 3 (16/12/2026): a aba Autorizações lê tudo de uma vez.
      .get(
        '/auth/profiles/:id/consents/overview',
        async ({ params, headers, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const author = actor(headers)
          if (author.kind !== 'parent')
            throw new ForbiddenError('Use a sessão do responsável na área dos pais.')
          return deps.service.overview(
            { userId: author.userId, sessionId: author.sessionId },
            params.id,
          )
        },
        { params: t.Object({ id }) },
      )
      .get(
        '/auth/profiles/:id/consents/review',
        async ({ params, query, headers, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const author = actor(headers)
          // O discriminante e seu ID nunca têm valores implícitos.
          if ((query.contextKind === 'platform') !== (query.contextId === undefined))
            throw new ValidationError('Selecione a aplicação correta da autorização.')
          const selection = ConsentSelectionSchema.parse({
            profileId: params.id,
            purpose: query.purpose,
            context:
              query.contextKind === 'platform'
                ? { kind: 'platform' }
                : query.contextKind === 'workshop_session'
                  ? { kind: 'workshop_session', sessionId: query.contextId }
                  : { kind: 'institution', institutionId: query.contextId },
          })
          return author.kind === 'support'
            ? deps.service.reviewAsSupport(
                { userId: author.userId, impersonatorUserId: author.impersonatorUserId },
                selection,
              )
            : deps.service.review({ userId: author.userId, sessionId: author.sessionId }, selection)
        },
        {
          params: t.Object({ id }),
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
        '/auth/profiles/:id/consents',
        async ({ params, body, headers, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const author = actor(headers)
          const command = { ...body, profileId: params.id }
          const result =
            author.kind === 'support'
              ? await deps.service.recordAsSupport(
                  { userId: author.userId, impersonatorUserId: author.impersonatorUserId },
                  command,
                )
              : await deps.service.record(
                  { userId: author.userId, sessionId: author.sessionId },
                  command,
                )
          set.status = 201
          return result
        },
        {
          params: t.Object({ id }),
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
  )
}
