import { Elysia, t } from 'elysia'
import type { InstitutionPeopleService } from '../../application/institution-people.service'
import { assertInternalCaller, inviteeAccount } from './auth'

/**
 * Rotas de quem foi convidado (lote 11), pelo gateway como todas: a borda injeta o
 * `x-internal-token` também na consulta pública.
 * - `POST /institutions/invitations/lookup` `{token}`: pública na borda (limite por IP). O token vai
 *   no corpo, nunca no caminho (o log de acesso da borda grava o caminho). Nunca devolve o e-mail
 *   inteiro nem ids; token desconhecido (ou de formato impossível) → 404.
 * - `POST /institutions/invitations/accept` `{token}`: JWT de conta ativa na borda; aqui a conta
 *   vem dos `x-auth-user-*`, e as sessões de perfil, Kids, suporte e computador são recusadas.
 * As duas respondem `private, no-store` (a resposta é da pessoa).
 */
export function invitationRoutes(deps: {
  people: InstitutionPeopleService
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/invitations' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/lookup',
      async ({ body }) => ({ invitation: await deps.people.publicView(body.token) }),
      { body: t.Object({ token: t.String({ minLength: 1, maxLength: 128 }) }) },
    )
    .post(
      '/accept',
      async ({ body, headers }) => deps.people.accept(body.token, inviteeAccount(headers)),
      { body: t.Object({ token: t.String({ minLength: 1, maxLength: 128 }) }) },
    )
}
