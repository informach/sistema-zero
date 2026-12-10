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
const offeringParams = t.Object({ institutionId: uuid, offeringId: uuid })
// A régua da oferta é do Core: um campo a mais (blocos, partes) chega até ela e vira a frase.
const offeringBody = t.Record(t.String({ maxLength: 40 }), t.Unknown(), { maxProperties: 10 })
const archiveBody = t.Object({ version: t.Integer({ minimum: 1 }) })
const scheduleParams = t.Object({ institutionId: uuid, scheduleId: uuid })
// A agenda inteira é conferida pelo Core (até 24 encontros): aqui só que é um objeto pequeno.
const scheduleBody = t.Record(t.String({ maxLength: 40 }), t.Unknown(), { maxProperties: 8 })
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
 * - E-3: `GET /workshop-courses` (os cursos ao vivo publicados que a escola pode escolher, nos
 *   formatos do contrato), `GET|POST /workshop-offerings`, `PATCH /workshop-offerings/:offeringId`
 *   (na versão vista) e `POST …/:offeringId/archive` `{version}`. Gestão, coordenação ou quem tem a
 *   delegação `select_content`. A oferta recusa blocos e partes: o conteúdo é o publicado.
 * - E-4: `GET|POST /workshop-schedules`, `POST /workshop-schedules/:scheduleId/reschedule` (uma
 *   agenda nova; a anterior fica `reagendada`) e `…/cancel` `{version}`. Gestão, coordenação ou a
 *   delegação `schedule` na turma; quem conduz precisa da delegação `conduct`. A reserva (salas,
 *   turma e pessoas) vence uma de cada vez sob a trava da escola.
 * - E-5: depois de gravar, a agenda vai ao Members (a turma do live; fora da transação) e o
 *   resultado fica em `materialization`; `POST …/:scheduleId/sync` tenta de novo.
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
    // ── E-3: os cursos que a escola pode escolher e a oferta ─────────────────────────────────
    .get(
      '/:institutionId/school/workshop-courses',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.workshops.courses(institutionId, schoolActor(headers, institutionId))
      },
      { params: spaceParams },
    )
    .get(
      '/:institutionId/school/workshop-offerings',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.workshops.offerings(institutionId, schoolActor(headers, institutionId))
      },
      { params: spaceParams },
    )
    .post(
      '/:institutionId/school/workshop-offerings',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        const result = await deps.workshops.createOffering(institutionId, body, actor)
        set.status = 201
        return result
      },
      { params: spaceParams, body: offeringBody },
    )
    .patch(
      '/:institutionId/school/workshop-offerings/:offeringId',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.workshops.updateOffering(
          institutionId,
          params.offeringId.toLowerCase(),
          body,
          actor,
        )
      },
      { params: offeringParams, body: offeringBody },
    )
    .post(
      '/:institutionId/school/workshop-offerings/:offeringId/archive',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.workshops.archiveOffering(
          institutionId,
          params.offeringId.toLowerCase(),
          body.version,
          actor,
        )
      },
      { params: offeringParams, body: archiveBody },
    )
    // ── E-4: a agenda e a reserva ─────────────────────────────────────────────────────────
    .get(
      '/:institutionId/school/workshop-schedules',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.workshops.schedules(institutionId, schoolActor(headers, institutionId))
      },
      { params: spaceParams },
    )
    .post(
      '/:institutionId/school/workshop-schedules',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        const result = await deps.workshops.createSchedule(institutionId, body, actor)
        set.status = 201
        return result
      },
      { params: spaceParams, body: scheduleBody },
    )
    .post(
      '/:institutionId/school/workshop-schedules/:scheduleId/reschedule',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.workshops.reschedule(
          institutionId,
          params.scheduleId.toLowerCase(),
          body,
          actor,
        )
      },
      { params: scheduleParams, body: scheduleBody },
    )
    .post(
      '/:institutionId/school/workshop-schedules/:scheduleId/cancel',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.workshops.cancelSchedule(
          institutionId,
          params.scheduleId.toLowerCase(),
          body.version,
          actor,
        )
      },
      { params: scheduleParams, body: archiveBody },
    )
    // E-5: tentar de novo levar a agenda ao Members (a turma do live).
    .post(
      '/:institutionId/school/workshop-schedules/:scheduleId/sync',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.workshops.sync(institutionId, params.scheduleId.toLowerCase(), actor)
      },
      { params: scheduleParams, body: emptyBody },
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
