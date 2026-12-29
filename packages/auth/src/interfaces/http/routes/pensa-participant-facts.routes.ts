import { UnauthorizedError } from '@sistemazero/core/http'
import { PensaParticipantFactsRequestSchema } from '@sistemazero/core/pensa-participant-facts'
import { Elysia } from 'elysia'
import type { ReadPensaParticipantFactsService } from '../../../application/internal/read-pensa-participant-facts.service'
import { requireInternalFactSource } from '../internal-auth'
export function pensaParticipantFactsRoutes(deps: {
  service: ReadPensaParticipantFactsService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalFactSource(headers, deps.internalToken)
      if (headers['x-consumer-id'] !== 'members')
        throw new UnauthorizedError('Consumidor interno inválido.')
    })
    .post('/auth/internal/pensa-participant-facts', ({ body }) => deps.service.execute(body), {
      body: PensaParticipantFactsRequestSchema.unwrap(),
    })
}
