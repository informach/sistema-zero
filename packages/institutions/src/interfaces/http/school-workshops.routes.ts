import { SCHOOL_WORKSHOP_ACTIONS, SCHOOL_WORKSHOP_FORMATS } from '@sistemazero/core/institutions'
import { Elysia, t } from 'elysia'
import type { InstitutionSchoolWorkshopsService } from '../../application/institution-school-workshops.service'
import { assertInternalCaller, requireInternalConsumer, schoolActor } from './auth'

const uuid = t.String({ format: 'uuid' })
const spaceParams = t.Object({ institutionId: uuid })
const delegationParams = t.Object({ institutionId: uuid, delegationId: uuid })
// A régua inteira é do Core (a frase vai no 400): aqui só que é um objeto pequeno.
const grantBody = t.Record(t.String({ maxLength: 40 }), t.Unknown(), { maxProperties: 12 })
const emptyBody = t.Optional(t.Object({}))
const authorityBody = t.Object({
  institutionId: uuid,
  userId: uuid,
  action: t.Union(SCHOOL_WORKSHOP_ACTIONS.map((action) => t.Literal(action))),
  classId: t.Nullable(uuid),
  format: t.Nullable(t.Union(SCHOOL_WORKSHOP_FORMATS.map((format) => t.Literal(format)))),
})

/**
 * Oficinas da escola, E-2: a delegação de educador, no espaço da escola (prefixo
 * `/institutions/space/:institutionId/school`), pelo gateway, com o `x-internal-token` e
 * `private, no-store`. Quem age vem do vínculo de escola do cabeçalho (`schoolActor`).
 *
 * - `GET /educator-delegations` (gestão e coordenação): as delegações, os limites das Oficinas e
 *   quantos lugares de educador estão em uso.
 * - `POST /educator-delegations` (201, gestão e coordenação): concede (régua do Core; 409 sem as
 *   Oficinas no contrato, com a pessoa já delegada ou no teto de educadores).
 * - `POST /educator-delegations/:delegationId/revoke` (gestão e coordenação): revoga.
 *
 * Fora do espaço: `POST /institutions/internal/school-workshops/authority` (só o consumidor HMAC
 * `members`): a autoridade atual de uma pessoa numa oficina da escola, sempre 200 com sim ou não.
 */
export function schoolWorkshopsRoutes(deps: {
  workshops: InstitutionSchoolWorkshopsService
  internalToken?: string
}) {
  const space = new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:institutionId/school/educator-delegations',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.workshops.list(institutionId, schoolActor(headers, institutionId))
      },
      { params: spaceParams },
    )
    .post(
      '/:institutionId/school/educator-delegations',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        const result = await deps.workshops.grant(institutionId, body, actor)
        set.status = 201
        return result
      },
      { params: spaceParams, body: grantBody },
    )
    .post(
      '/:institutionId/school/educator-delegations/:delegationId/revoke',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.workshops.revoke(institutionId, params.delegationId.toLowerCase(), actor)
      },
      { params: delegationParams, body: emptyBody },
    )
  const internal = new Elysia({ prefix: '/institutions/internal/school-workshops' })
    .onTransform(({ headers, set }) => {
      requireInternalConsumer(headers, 'members', deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/authority',
      ({ body }) =>
        deps.workshops.authority(body.institutionId.toLowerCase(), {
          userId: body.userId.toLowerCase(),
          action: body.action,
          classId: body.classId?.toLowerCase() ?? null,
          format: body.format,
        }),
      { body: authorityBody },
    )
  return new Elysia().use(space).use(internal)
}
