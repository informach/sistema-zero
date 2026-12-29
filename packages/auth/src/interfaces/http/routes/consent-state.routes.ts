import { CONSENT_PURPOSES } from '@sistemazero/core/consents'
import { UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { ConsentService } from '../../../application/consents/consent.service'
import { requireInternalToken } from '../internal-auth'

/** Estado mínimo familiar: nunca prova licença, papel institucional ou leitura de prontuário. */
export function consentStateRoutes(deps: {
  service: Pick<ConsentService, 'current'>
  internalToken: string | undefined
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  return new Elysia().post(
    '/auth/internal/consent-state',
    async ({ body, headers, set }) => {
      if (!deps.internalToken || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.current(body)
    },
    {
      body: t.Object(
        {
          profileId: id,
          purpose: t.Union(CONSENT_PURPOSES.map((value) => t.Literal(value))),
          context: t.Union([
            t.Object({ kind: t.Literal('platform') }, { additionalProperties: false }),
            t.Object(
              { kind: t.Literal('workshop_session'), sessionId: id },
              { additionalProperties: false },
            ),
            t.Object(
              { kind: t.Literal('institution'), institutionId: id },
              { additionalProperties: false },
            ),
          ]),
        },
        { additionalProperties: false },
      ),
    },
  )
}
