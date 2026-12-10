import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { SchoolWorkshopHelpService } from '../../../application/support-routing/school-workshop-help.service'
import { assertInternalCaller } from '../auth'
import { resolveLiveActor } from './live.routes'

const Uuid = t.String({ format: 'uuid' })
const BASE = '/members/school/workshop-help'

/**
 * E-7, oficinas da escola: a educadora lê e responde no app Escola o "Preciso de ajuda" que as
 * crianças pedem nos encontros. Só a sessão do app Escola com vínculo de equipe (sem suporte nem
 * Kids) leva as escolas ao ator; quem pode ver cada conversa é conferido no serviço, a cada pedido.
 * O corpo da resposta é validado no serviço pelo schema estrito.
 */
export function schoolWorkshopHelpRoutes(deps: {
  help: SchoolWorkshopHelpService
  internalToken: string | undefined
}) {
  return new Elysia({ name: 'school-workshop-help' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get(`${BASE}`, ({ headers }) => deps.help.list(resolveLiveActor(headers)))
    .get(
      `${BASE}/:id`,
      ({ headers, params, query }) =>
        deps.help.conversation(resolveLiveActor(headers), params.id, query.before),
      {
        params: t.Object({ id: Uuid }),
        query: t.Object(
          { before: t.Optional(t.String({ maxLength: 12 })) },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      `${BASE}/:id/reply`,
      ({ headers, params, body }) => deps.help.reply(resolveLiveActor(headers), params.id, body),
      { params: t.Object({ id: Uuid }), body: t.Unknown() },
    )
    .post(
      `${BASE}/:id/read`,
      ({ headers, params }) => deps.help.markRead(resolveLiveActor(headers), params.id),
      {
        params: t.Object({ id: Uuid }),
      },
    )
}
