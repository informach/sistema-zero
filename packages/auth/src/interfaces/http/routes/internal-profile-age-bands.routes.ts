import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ReadProfileAgeBandsService } from '../../../application/internal/read-profile-age-bands.service'
import { requireInternalFactSource } from '../internal-auth'

/**
 * `POST /auth/internal/profiles/age-bands` (rota relativa sob `/auth/internal`): faixa etária pela
 * data de nascimento, S2S direto do members. Mesma guarda das leituras de fato (`ranking-cohort-facts`):
 * token configurado e conferido, sem principal humano (`authorization`/`x-auth-*`) e só o consumidor
 * `members`. O corpo é validado uma vez, pelo contrato do core no serviço.
 */
export function internalProfileAgeBandsRoutes(deps: {
  read: Pick<ReadProfileAgeBandsService, 'execute'>
  internalToken: string | undefined
}) {
  return new Elysia().post('/profiles/age-bands', ({ body, headers, set }) => {
    set.headers['cache-control'] = 'private, no-store'
    requireInternalFactSource(headers, deps.internalToken)
    if (headers['x-consumer-id'] !== 'members')
      throw new UnauthorizedError('Origem interna inválida.')
    return deps.read.execute(body)
  })
}
