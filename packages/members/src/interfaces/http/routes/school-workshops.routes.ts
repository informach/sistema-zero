import {
  LiveSchoolWorkshopCancelSchema,
  LiveSchoolWorkshopCommandSchema,
} from '@sistemazero/core/live'
import { Elysia } from 'elysia'
import type { LiveService } from '../../../application/live/live.service'
import { assertInternalCaller } from '../auth'

const FORBIDDEN_CONSUMER = { error: { code: 'FORBIDDEN', message: 'Consumidor não permitido.' } }
const UNAVAILABLE = {
  error: { code: 'LIVE_UNAVAILABLE', message: 'As oficinas da escola não estão disponíveis.' },
}

export interface SchoolWorkshopsRoutesDeps {
  /** Token interno do gateway (defesa em profundidade). Vazio em dev → checagem desligada. */
  internalToken?: string
  live?: Pick<LiveService, 'materializeSchoolWorkshop' | 'cancelSchoolWorkshop'>
}

/**
 * Oficinas da escola E-5: o serviço das escolas materializa a agenda numa turma do live. Só o
 * consumidor `institutions` (o `x-consumer-id` que a borda re-injeta depois do HMAC) com o token
 * interno; respostas `private, no-store`.
 *
 * - `POST /members/internal/school-workshops/materialize`: cria a turma, devolve a mesma na
 *   repetição e refaz as datas no reagendamento (200 `materialized` com quem ficou de fora, ou
 *   `refused` com a frase).
 * - `POST /members/internal/school-workshops/cancel`: a turma fecha e as vagas saem (200).
 */
export function schoolWorkshopsRoutes(deps: SchoolWorkshopsRoutesDeps) {
  const institutionsOnly = (consumer: string | undefined) =>
    Boolean(deps.internalToken) && consumer === 'institutions'
  return new Elysia({ prefix: '/members/internal/school-workshops' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/materialize',
      async ({ headers, body, set }) => {
        if (!institutionsOnly(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.live) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.live.materializeSchoolWorkshop(body)
      },
      { body: LiveSchoolWorkshopCommandSchema },
    )
    .post(
      '/cancel',
      async ({ headers, body, set }) => {
        if (!institutionsOnly(headers['x-consumer-id'])) {
          set.status = 403
          return FORBIDDEN_CONSUMER
        }
        if (!deps.live) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.live.cancelSchoolWorkshop(body)
      },
      { body: LiveSchoolWorkshopCancelSchema },
    )
}
