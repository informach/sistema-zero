import { Elysia, t } from 'elysia'
import type { InstitutionAssignmentService } from '../../application/institution-assignment.service'
import { assertInternalCaller, assignmentActor } from './auth'

const uuid = t.String({ format: 'uuid' })
const spaceParams = t.Object({ institutionId: uuid })
const assignmentParams = t.Object({ institutionId: uuid, assignmentId: uuid })
// A régua de cada campo é a do core (a frase vai no 400 `ASSIGNMENT_INVALID`): aqui só a forma e um
// teto contra corpo enorme, folgado o bastante para a frase da régua aparecer (61 crianças, 4
// habilidades, um dia torto).
const day = t.Union([t.String({ maxLength: 40 }), t.Null()])
const fields = {
  lessonSetId: t.String({ maxLength: 64 }),
  profileIds: t.Array(t.String({ maxLength: 64 }), { maxItems: 200 }),
  startsOn: day,
  dueOn: day,
  acceptLate: t.Boolean(),
  grading: t.Boolean(),
  objective: t.Union([t.String({ maxLength: 1000 }), t.Null()]),
  weeklyLessons: t.Union([t.Number(), t.Null()]),
  reviewOn: day,
  focusSkills: t.Array(t.String({ maxLength: 40 }), { maxItems: 12 }),
}
const createBody = t.Object({
  requestId: t.Optional(t.Union([t.String({ maxLength: 64 }), t.Null()])),
  pass: t.Boolean(),
  lessonSetId: fields.lessonSetId,
  profileIds: t.Optional(fields.profileIds),
  startsOn: t.Optional(fields.startsOn),
  dueOn: t.Optional(fields.dueOn),
  acceptLate: t.Optional(fields.acceptLate),
  grading: t.Optional(fields.grading),
  objective: t.Optional(fields.objective),
  weeklyLessons: t.Optional(fields.weeklyLessons),
  reviewOn: t.Optional(fields.reviewOn),
  focusSkills: t.Optional(fields.focusSkills),
})
const patchBody = t.Object({
  lessonSetId: t.Optional(fields.lessonSetId),
  profileIds: t.Optional(fields.profileIds),
  startsOn: t.Optional(fields.startsOn),
  dueOn: t.Optional(fields.dueOn),
  acceptLate: t.Optional(fields.acceptLate),
  grading: t.Optional(fields.grading),
  objective: t.Optional(fields.objective),
  weeklyLessons: t.Optional(fields.weeklyLessons),
  reviewOn: t.Optional(fields.reviewOn),
  focusSkills: t.Optional(fields.focusSkills),
})
// ⚠️ Em QUERY opcional, união de literais (o `UnionEnum` ausente vira o primeiro valor no Elysia).
const listQuery = t.Object({
  state: t.Optional(t.Union([t.Literal('abertas'), t.Literal('encerradas')])),
})
const detailQuery = t.Object({ profileId: t.Optional(uuid) })
const emptyBody = t.Optional(t.Object({}))

/**
 * Rotas do espaço da instituição para a tarefa e o plano combinado (lote 18, seção 4.7 do
 * contrato), prefixo `/institutions/space/:institutionId/assignments`, todas pelo gateway, com o
 * `x-internal-token` e `private, no-store`. Autorizadas pelo vínculo do cabeçalho
 * `x-auth-institutions` (`assignmentActor`); o id da URL só escolhe. As escritas recusam o suporte
 * e conferem o vínculo de novo na hora, no auth (o serviço).
 *
 * - `GET /options` (quem passa): o tipo, os conjuntos usáveis, as crianças e se a nota existe.
 * - `GET ''?state=abertas|encerradas` (quem tem acesso): as 100 mais novas.
 * - `POST ''` (quem passa): 201 `{assignment}`, ou 200 com o mesmo `requestId`.
 * - `GET /:assignmentId?profileId=` (quem tem os fatos e alcança a tarefa): o detalhe.
 * - `PATCH /:assignmentId`, `POST /:assignmentId/pass` e `/end` (quem passa e alcança).
 */
export function assignmentRoutes(deps: {
  assignments: InstitutionAssignmentService
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:institutionId/assignments/options',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.assignments.options(institutionId, assignmentActor(headers, institutionId))
      },
      { params: spaceParams },
    )
    .get(
      '/:institutionId/assignments',
      ({ params, headers, query }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.assignments.list(
          institutionId,
          assignmentActor(headers, institutionId),
          query.state ?? 'abertas',
        )
      },
      { params: spaceParams, query: listQuery },
    )
    .post(
      '/:institutionId/assignments',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = assignmentActor(headers, institutionId, { write: true })
        const { assignment, created } = await deps.assignments.create(institutionId, body, actor)
        set.status = created ? 201 : 200
        return { assignment }
      },
      { params: spaceParams, body: createBody },
    )
    .get(
      '/:institutionId/assignments/:assignmentId',
      ({ params, headers, query }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.assignments.get(
          institutionId,
          params.assignmentId.toLowerCase(),
          assignmentActor(headers, institutionId),
          query.profileId,
        )
      },
      { params: assignmentParams, query: detailQuery },
    )
    .patch(
      '/:institutionId/assignments/:assignmentId',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.assignments.patch(
          institutionId,
          params.assignmentId.toLowerCase(),
          body,
          assignmentActor(headers, institutionId, { write: true }),
        )
      },
      { params: assignmentParams, body: patchBody },
    )
    .post(
      '/:institutionId/assignments/:assignmentId/pass',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.assignments.pass(
          institutionId,
          params.assignmentId.toLowerCase(),
          assignmentActor(headers, institutionId, { write: true }),
        )
      },
      { params: assignmentParams, body: emptyBody },
    )
    .post(
      '/:institutionId/assignments/:assignmentId/end',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.assignments.end(
          institutionId,
          params.assignmentId.toLowerCase(),
          assignmentActor(headers, institutionId, { write: true }),
        )
      },
      { params: assignmentParams, body: emptyBody },
    )
}
