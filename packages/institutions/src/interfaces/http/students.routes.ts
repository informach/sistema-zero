import { Elysia, t } from 'elysia'
import type { InstitutionSchoolStudentsService } from '../../application/institution-school-students.service'
import { assertInternalCaller, schoolActor } from './auth'

/**
 * O teto do corpo da prévia da planilha (até 500 alunos e 200 mil caracteres no JSON). Só esta rota
 * passa dos 16 KB do serviço (`MAX_REQUEST_BODY_BYTES`): o `onParse` do servidor escolhe o teto pelo
 * caminho (`requestBodyLimit`).
 */
export const SCHOOL_IMPORT_MAX_BODY_BYTES = 512 * 1024

const IMPORT_PREVIEW_PATH = /^\/institutions\/space\/[^/]+\/school\/imports\/?$/

/** O teto do corpo deste pedido: o da prévia da planilha (POST `…/school/imports`) ou o do serviço. */
export function requestBodyLimit(request: Request, serviceLimit: number): number {
  return request.method === 'POST' && IMPORT_PREVIEW_PATH.test(new URL(request.url).pathname)
    ? Math.max(serviceLimit, SCHOOL_IMPORT_MAX_BODY_BYTES)
    : serviceLimit
}

const uuid = t.String({ format: 'uuid' })
const spaceParams = t.Object({ institutionId: uuid })
const batchParams = t.Object({ institutionId: uuid, batchId: uuid })
const enrollmentParams = t.Object({ institutionId: uuid, enrollmentId: uuid })
const yearParams = t.Object({ institutionId: uuid, yearId: uuid })
// A régua de cada campo é a do serviço e a do core (a frase vai no 400 `SCHOOL_INVALID`): aqui só a
// forma. O texto da planilha passa do teto do core de propósito: quem passa um pouco recebe a frase
// do core ("grande demais"), não o envelope fixo; o teto de verdade é o do corpo
// (`SCHOOL_IMPORT_MAX_BODY_BYTES`, só nesta rota).
const importBody = t.Object({
  fileName: t.Optional(t.String({ maxLength: 500 })),
  csv: t.String({ maxLength: 400_000 }),
  schoolYearId: t.Optional(uuid),
})
const studentsQuery = t.Object({
  classId: t.Optional(uuid),
  status: t.Optional(t.String({ maxLength: 20 })),
  // A página: o `nextCursor` da anterior e quantos por vez (o serviço confere, com a frase).
  cursor: t.Optional(t.String({ maxLength: 1000 })),
  limit: t.Optional(t.String({ maxLength: 10 })),
})
const moveBody = t.Object({ classId: uuid })
const emptyBody = t.Optional(t.Object({}))

/**
 * E3 (Sistema Zero Escola): os alunos, a planilha e a matrícula na turma, no espaço da escola
 * (prefixo `/institutions/space/:institutionId/school`), todas pelo gateway, com o
 * `x-internal-token` e `private, no-store`. Só a gestão e a coordenação (o vínculo de escola do
 * cabeçalho; o serviço confere o convite aceito no banco e, nas escritas, o vínculo no auth; o
 * suporte não escreve).
 *
 * - `POST /imports` `{fileName?, csv, schoolYearId?}` (201): a prévia da planilha (G8).
 * - `GET /imports/:batchId`, `POST /imports/:batchId/apply` e `/discard`.
 * - `GET /students?classId=&status=&cursor=&limit=` (G9): os alunos com a matrícula de agora, em
 *   páginas por nome (200 sem dizer, até 500; `nextCursor` pede a próxima).
 * - `POST /enrollments/:enrollmentId/activate`, `/end` e `/move` `{classId}`.
 * - `GET /years/:yearId/export`: a planilha das turmas do ano (CSV, para baixar).
 */
export function studentRoutes(deps: {
  students: InstitutionSchoolStudentsService
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/:institutionId/school/imports',
      async ({ params, headers, body, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        const result = await deps.students.preview(institutionId, body, actor)
        set.status = 201
        return result
      },
      { params: spaceParams, body: importBody },
    )
    .get(
      '/:institutionId/school/imports/:batchId',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.students.batch(
          institutionId,
          params.batchId.toLowerCase(),
          schoolActor(headers, institutionId),
        )
      },
      { params: batchParams },
    )
    .post(
      '/:institutionId/school/imports/:batchId/apply',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.students.apply(institutionId, params.batchId.toLowerCase(), actor)
      },
      { params: batchParams, body: emptyBody },
    )
    .post(
      '/:institutionId/school/imports/:batchId/discard',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.students.discard(institutionId, params.batchId.toLowerCase(), actor)
      },
      { params: batchParams, body: emptyBody },
    )
    .get(
      '/:institutionId/school/students',
      ({ params, headers, query }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.students.students(institutionId, schoolActor(headers, institutionId), {
          classId: query.classId,
          status: query.status,
          cursor: query.cursor,
          limit: query.limit,
        })
      },
      { params: spaceParams, query: studentsQuery },
    )
    .post(
      '/:institutionId/school/enrollments/:enrollmentId/activate',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.students.activate(institutionId, params.enrollmentId, actor)
      },
      { params: enrollmentParams, body: emptyBody },
    )
    .post(
      '/:institutionId/school/enrollments/:enrollmentId/end',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.students.end(institutionId, params.enrollmentId, actor)
      },
      { params: enrollmentParams, body: emptyBody },
    )
    .post(
      '/:institutionId/school/enrollments/:enrollmentId/move',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.students.move(institutionId, params.enrollmentId, body.classId, actor)
      },
      { params: enrollmentParams, body: moveBody },
    )
    .get(
      '/:institutionId/school/years/:yearId/export',
      async ({ params, headers, set }) => {
        const institutionId = params.institutionId.toLowerCase()
        const { fileName, csv } = await deps.students.exportYear(
          institutionId,
          params.yearId,
          schoolActor(headers, institutionId),
        )
        set.headers['content-type'] = 'text/csv; charset=utf-8'
        set.headers['content-disposition'] = `attachment; filename="${fileName}"`
        return csv
      },
      { params: yearParams },
    )
}
