import { PROFILE_AGE_BANDS_MAX } from '@sistemazero/core/age-bands'
import { Elysia, t } from 'elysia'
import type { ReadProfileAgeBandsService } from '../../../application/internal/read-profile-age-bands.service'
import { requireInternalToken } from '../internal-auth'

/**
 * `POST /auth/internal/profiles/age-bands` (rota relativa sob `/auth/internal`): faixa etária pela
 * data de nascimento, S2S direto do members (`x-internal-token`). Nunca devolve a data.
 */
export function internalProfileAgeBandsRoutes(deps: {
  read: Pick<ReadProfileAgeBandsService, 'execute'>
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/profiles/age-bands',
    ({ body, headers, set }) => {
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      return deps.read.execute(body)
    },
    {
      body: t.Object(
        {
          profileIds: t.Array(t.String({ format: 'uuid' }), {
            minItems: 1,
            maxItems: PROFILE_AGE_BANDS_MAX,
          }),
        },
        { additionalProperties: false },
      ),
    },
  )
}
