import { Elysia, t } from 'elysia'
import type { InstitutionSchoolService } from '../../application/institution-school.service'
import { assertInternalCaller, schoolActor } from './auth'

const uuid = t.String({ format: 'uuid' })
const spaceParams = t.Object({ institutionId: uuid })
const yearParams = t.Object({ institutionId: uuid, yearId: uuid })
const classParams = t.Object({ institutionId: uuid, classId: uuid })
const teacherParams = t.Object({ institutionId: uuid, classId: uuid, userId: uuid })
const day = t.String({ maxLength: 20 })
// A régua de cada campo é a do serviço (a frase vai no 400 `SCHOOL_INVALID`): aqui só a forma.
const yearBody = t.Object({
  label: t.String({ maxLength: 200 }),
  startsOn: day,
  endsOn: day,
  status: t.Optional(t.String({ maxLength: 20 })),
})
const yearPatchBody = t.Object({
  label: t.Optional(t.String({ maxLength: 200 })),
  startsOn: t.Optional(day),
  endsOn: t.Optional(day),
  status: t.Optional(t.String({ maxLength: 20 })),
})
const classBody = t.Object({
  schoolYearId: uuid,
  name: t.String({ maxLength: 200 }),
  grade: t.String({ maxLength: 10 }),
  shift: t.String({ maxLength: 20 }),
  capacity: t.Optional(t.Number()),
  zappyRule: t.Optional(t.Nullable(t.String({ maxLength: 20 }))),
  ageBand: t.Optional(t.String({ maxLength: 20 })),
  rankingEnabled: t.Optional(t.Boolean()),
})
const classPatchBody = t.Object({
  name: t.Optional(t.String({ maxLength: 200 })),
  shift: t.Optional(t.String({ maxLength: 20 })),
  capacity: t.Optional(t.Number()),
  zappyRule: t.Optional(t.Nullable(t.String({ maxLength: 20 }))),
  ageBand: t.Optional(t.String({ maxLength: 20 })),
  rankingEnabled: t.Optional(t.Boolean()),
})
const classesQuery = t.Object({ yearId: t.Optional(uuid) })
const emptyBody = t.Optional(t.Object({}))

/**
 * E2 (Sistema Zero Escola): o espaço da escola, prefixo `/institutions/space/:institutionId/school`,
 * todas pelo gateway, com o `x-internal-token` e `private, no-store`. Autorizadas pelo vínculo de
 * escola do cabeçalho `x-auth-institutions` (`schoolActor`); o id da URL só escolhe. O serviço
 * confere o convite aceito no banco a cada pedido; as escritas recusam o suporte e conferem o
 * vínculo de novo na hora, no auth.
 *
 * - `GET ''` (gestão, coordenação e professor): a unidade (G3 e o cabeçalho do app).
 * - `GET /contract` e `GET /charges` (só a gestão): o contrato em vigor com as contas (G5) e as
 *   cobranças.
 * - `GET /implantation` (gestão e coordenação): os passos e os encontros (G2).
 * - `GET /years`, `POST /years` (201) e `PATCH /years/:yearId` (gestão e coordenação).
 * - `GET /classes?yearId=`, `POST /classes` (201), `PATCH /classes/:classId`,
 *   `PUT /classes/:classId/ranking` `{enabled}` (também quem dá aula na turma, U3),
 *   `POST /classes/:classId/close`, `PUT` e `DELETE /classes/:classId/teachers/:userId` (gestão e
 *   coordenação, G7).
 * - `GET /my-classes` (quem trabalha na escola): as turmas em que a pessoa dá aula (P1).
 */
export function schoolRoutes(deps: { schools: InstitutionSchoolService; internalToken?: string }) {
  return (
    new Elysia({ prefix: '/institutions/space' })
      .onTransform(({ headers, set }) => {
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
        set.headers['cache-control'] = 'private, no-store'
      })
      .get(
        '/:institutionId/school',
        async ({ params, headers }) => {
          const institutionId = params.institutionId.toLowerCase()
          return {
            school: await deps.schools.unit(institutionId, schoolActor(headers, institutionId)),
          }
        },
        { params: spaceParams },
      )
      .get(
        '/:institutionId/school/contract',
        ({ params, headers }) => {
          const institutionId = params.institutionId.toLowerCase()
          return deps.schools.contract(institutionId, schoolActor(headers, institutionId))
        },
        { params: spaceParams },
      )
      .get(
        '/:institutionId/school/charges',
        ({ params, headers }) => {
          const institutionId = params.institutionId.toLowerCase()
          return deps.schools.charges(institutionId, schoolActor(headers, institutionId))
        },
        { params: spaceParams },
      )
      .get(
        '/:institutionId/school/implantation',
        ({ params, headers }) => {
          const institutionId = params.institutionId.toLowerCase()
          return deps.schools.implantation(institutionId, schoolActor(headers, institutionId))
        },
        { params: spaceParams },
      )
      .get(
        '/:institutionId/school/years',
        ({ params, headers }) => {
          const institutionId = params.institutionId.toLowerCase()
          return deps.schools.years(institutionId, schoolActor(headers, institutionId))
        },
        { params: spaceParams },
      )
      .post(
        '/:institutionId/school/years',
        async ({ params, headers, body, set }) => {
          const institutionId = params.institutionId.toLowerCase()
          const actor = schoolActor(headers, institutionId, { write: true })
          const year = await deps.schools.createYear(institutionId, body, actor)
          set.status = 201
          return { year }
        },
        { params: spaceParams, body: yearBody },
      )
      .patch(
        '/:institutionId/school/years/:yearId',
        async ({ params, headers, body }) => {
          const institutionId = params.institutionId.toLowerCase()
          const actor = schoolActor(headers, institutionId, { write: true })
          return {
            year: await deps.schools.updateYear(
              institutionId,
              params.yearId.toLowerCase(),
              body,
              actor,
            ),
          }
        },
        { params: yearParams, body: yearPatchBody },
      )
      .get(
        '/:institutionId/school/classes',
        ({ params, headers, query }) => {
          const institutionId = params.institutionId.toLowerCase()
          return deps.schools.classes(institutionId, schoolActor(headers, institutionId), {
            schoolYearId: query.yearId?.toLowerCase(),
          })
        },
        { params: spaceParams, query: classesQuery },
      )
      .post(
        '/:institutionId/school/classes',
        async ({ params, headers, body, set }) => {
          const institutionId = params.institutionId.toLowerCase()
          const actor = schoolActor(headers, institutionId, { write: true })
          const created = await deps.schools.createClass(institutionId, body, actor)
          set.status = 201
          return { class: created }
        },
        { params: spaceParams, body: classBody },
      )
      .patch(
        '/:institutionId/school/classes/:classId',
        async ({ params, headers, body }) => {
          const institutionId = params.institutionId.toLowerCase()
          const actor = schoolActor(headers, institutionId, { write: true })
          return {
            class: await deps.schools.updateClass(
              institutionId,
              params.classId.toLowerCase(),
              body,
              actor,
            ),
          }
        },
        { params: classParams, body: classPatchBody },
      )
      // Trilhas por faixa (U3): o ranking da turma nos tablets, também por quem dá aula na turma.
      .put(
        '/:institutionId/school/classes/:classId/ranking',
        async ({ params, headers, body }) => {
          const institutionId = params.institutionId.toLowerCase()
          const actor = schoolActor(headers, institutionId, { write: true })
          return {
            class: await deps.schools.setClassRanking(
              institutionId,
              params.classId.toLowerCase(),
              body,
              actor,
            ),
          }
        },
        { params: classParams, body: t.Object({ enabled: t.Boolean() }) },
      )
      .post(
        '/:institutionId/school/classes/:classId/close',
        async ({ params, headers }) => {
          const institutionId = params.institutionId.toLowerCase()
          const actor = schoolActor(headers, institutionId, { write: true })
          return {
            class: await deps.schools.closeClass(
              institutionId,
              params.classId.toLowerCase(),
              actor,
            ),
          }
        },
        { params: classParams, body: emptyBody },
      )
      .put(
        '/:institutionId/school/classes/:classId/teachers/:userId',
        async ({ params, headers }) => {
          const institutionId = params.institutionId.toLowerCase()
          const actor = schoolActor(headers, institutionId, { write: true })
          return {
            class: await deps.schools.addTeacher(
              institutionId,
              params.classId.toLowerCase(),
              params.userId,
              actor,
            ),
          }
        },
        { params: teacherParams, body: emptyBody },
      )
      .delete(
        '/:institutionId/school/classes/:classId/teachers/:userId',
        async ({ params, headers }) => {
          const institutionId = params.institutionId.toLowerCase()
          const actor = schoolActor(headers, institutionId, { write: true })
          return {
            class: await deps.schools.removeTeacher(
              institutionId,
              params.classId.toLowerCase(),
              params.userId,
              actor,
            ),
          }
        },
        { params: teacherParams },
      )
      .get(
        '/:institutionId/school/my-classes',
        ({ params, headers }) => {
          const institutionId = params.institutionId.toLowerCase()
          return deps.schools.myClasses(institutionId, schoolActor(headers, institutionId))
        },
        { params: spaceParams },
      )
  )
}
