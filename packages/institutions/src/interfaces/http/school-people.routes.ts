import { Elysia, t } from 'elysia'
import type { InstitutionSchoolPeopleService } from '../../application/institution-school-people.service'
import { assertInternalCaller, schoolActor } from './auth'

const uuid = t.String({ format: 'uuid' })
const spaceParams = t.Object({ institutionId: uuid })
const invitationParams = t.Object({ institutionId: uuid, invitationId: uuid })
// A régua do e-mail e da função é a do serviço (a frase vai no 400): aqui só a forma.
const inviteBody = t.Object({
  email: t.String({ maxLength: 320 }),
  role: t.String({ maxLength: 20 }),
})
const emptyBody = t.Optional(t.Object({}))

/**
 * A2 (Sistema Zero Escola, G6 Equipe): a equipe da escola pelo app Escola, no espaço da escola
 * (prefixo `/institutions/space/:institutionId/school`), todas pelo gateway, com o
 * `x-internal-token` e `private, no-store`. Quem age vem do vínculo de escola do cabeçalho
 * (`schoolActor`); o serviço confere o convite aceito no banco e, nas escritas, o vínculo em vigor
 * no auth. O suporte não escreve.
 *
 * - `GET /people` (gestão e coordenação): as pessoas da escola com a situação.
 * - `POST /invitations` `{email, role}` (201, só a gestão): o convite (14 dias), com o limite de
 *   professores do plano (409 `TEACHER_LIMIT`).
 * - `POST /invitations/:invitationId/resend` e `/revoke` (só a gestão): reenviar; cancelar o convite
 *   ou tirar a pessoa da equipe (ninguém tira a si mesmo).
 */
export function schoolPeopleRoutes(deps: {
  people: InstitutionSchoolPeopleService
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:institutionId/school/people',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.people.list(institutionId, schoolActor(headers, institutionId))
      },
      { params: spaceParams },
    )
    .post(
      '/:institutionId/school/invitations',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        const result = await deps.people.invite(institutionId, body, actor)
        set.status = 201
        return result
      },
      { params: spaceParams, body: inviteBody },
    )
    .post(
      '/:institutionId/school/invitations/:invitationId/resend',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.people.resend(institutionId, params.invitationId.toLowerCase(), actor)
      },
      { params: invitationParams, body: emptyBody },
    )
    .post(
      '/:institutionId/school/invitations/:invitationId/revoke',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.people.revoke(institutionId, params.invitationId.toLowerCase(), actor)
      },
      { params: invitationParams, body: emptyBody },
    )
}
