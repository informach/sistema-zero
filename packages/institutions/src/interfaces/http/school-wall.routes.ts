import { Elysia, t } from 'elysia'
import type { InstitutionSchoolAccessService } from '../../application/institution-school-access.service'
import type { InstitutionSchoolWallService } from '../../application/institution-school-wall.service'
import { SchoolNotFoundError } from '../../domain/school'
import { assertInternalCaller, schoolActor, schoolStudent } from './auth'

const uuid = t.String({ format: 'uuid' })
const postParams = t.Object({ postId: uuid })
const spaceParams = t.Object({ institutionId: uuid })
const spacePostParams = t.Object({ institutionId: uuid, postId: uuid })
const wallQuery = t.Object({
  view: t.Optional(t.String({ maxLength: 10 })),
  q: t.Optional(t.String({ maxLength: 200 })),
  cursor: t.Optional(t.String({ maxLength: 200 })),
})
const reviewQuery = t.Object({ classId: t.Optional(uuid) })
// A régua de cada campo é a do core (a frase vai na resposta): aqui só a forma.
const submitBody = t.Object({
  lessonId: t.Optional(t.Unknown()),
  blockId: t.Optional(t.Unknown()),
  revision: t.Optional(t.Unknown()),
  contentFingerprint: t.Optional(t.Unknown()),
  requestId: t.Optional(t.Unknown()),
})
const decisionBody = t.Object({
  decision: t.Optional(t.Unknown()),
  revision: t.Optional(t.Unknown()),
  contentFingerprint: t.Optional(t.Unknown()),
  reason: t.Optional(t.Unknown()),
})
const emptyBody = t.Optional(t.Object({}))

/**
 * C4 (Sistema Zero Escola, S03): o mural da escola no tablet (K5), pela sessão do crachá que a borda
 * conferiu no Auth. A escola é a da claim, o perfil é o do `sub`; a matrícula ATIVA de agora decide
 * (o perfil fora da matrícula é corrigido pelo Auth uma vez, como nas rotas do aluno).
 *
 * - `GET /institutions/school-student/wall?view=todos|turma|meus&q=&cursor=`
 * - `GET /institutions/school-student/wall/posts/:postId`
 * - `POST /institutions/school-student/wall/posts/:postId/play`
 * - `POST /institutions/school-student/wall/posts` (201 no envio novo)
 * - `POST /institutions/school-student/wall/posts/:postId/withdraw`
 */
export function schoolWallStudentRoutes(deps: {
  wall: InstitutionSchoolWallService
  access: InstitutionSchoolAccessService
  internalToken?: string
}) {
  async function withProfile<T>(
    student: { institutionId: string; profileId: string },
    work: () => Promise<T>,
  ): Promise<T> {
    try {
      return await work()
    } catch (error) {
      if (!(error instanceof SchoolNotFoundError)) throw error
      if (!(await deps.access.syncStudentProfile(student.institutionId, student.profileId)))
        throw error
      return work()
    }
  }
  return new Elysia({ prefix: '/institutions/school-student/wall' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '',
      ({ headers, query }) => {
        const student = schoolStudent(headers)
        return withProfile(student, () =>
          deps.wall.studentWall(student.institutionId, student.profileId, query),
        )
      },
      { query: wallQuery },
    )
    .get(
      '/posts/:postId',
      ({ headers, params }) => {
        const student = schoolStudent(headers)
        return withProfile(student, () =>
          deps.wall.studentPost(student.institutionId, student.profileId, params.postId),
        )
      },
      { params: postParams },
    )
    .post(
      '/posts/:postId/play',
      ({ headers, params }) => {
        const student = schoolStudent(headers)
        return withProfile(student, () =>
          deps.wall.studentPlay(student.institutionId, student.profileId, params.postId),
        )
      },
      { params: postParams, body: emptyBody },
    )
    .post(
      '/posts',
      async ({ headers, body, set }) => {
        const student = schoolStudent(headers)
        const result = await withProfile(student, () =>
          deps.wall.studentSubmit(student.institutionId, student.profileId, body),
        )
        set.status = result.created ? 201 : 200
        return result
      },
      { body: submitBody },
    )
    .post(
      '/posts/:postId/withdraw',
      ({ headers, params }) => {
        const student = schoolStudent(headers)
        return withProfile(student, () =>
          deps.wall.studentWithdraw(student.institutionId, student.profileId, params.postId),
        )
      },
      { params: postParams, body: emptyBody },
    )
}

/**
 * C4: o mural da escola para a equipe no app Escola (P1 e P2), no espaço da escola. O vínculo de
 * escola vem do cabeçalho `x-auth-institutions` (o id da URL só escolhe); o convite aceito é
 * conferido no banco a cada pedido e, ao decidir, o vínculo de novo no Auth.
 *
 * - `GET /institutions/space/:institutionId/school/wall?classId=` (P2, aba "Mural da turma")
 * - `GET /institutions/space/:institutionId/school/wall/attention` (P1)
 * - `POST /institutions/space/:institutionId/school/wall/posts/:postId/decision`
 * - `POST /institutions/space/:institutionId/school/wall/posts/:postId/play`
 */
export function schoolWallSpaceRoutes(deps: {
  wall: InstitutionSchoolWallService
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:institutionId/school/wall',
      ({ params, headers, query }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.wall.review(institutionId, schoolActor(headers, institutionId), query)
      },
      { params: spaceParams, query: reviewQuery },
    )
    .get(
      '/:institutionId/school/wall/attention',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.wall.attention(institutionId, schoolActor(headers, institutionId))
      },
      { params: spaceParams },
    )
    .post(
      '/:institutionId/school/wall/posts/:postId/decision',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        const actor = schoolActor(headers, institutionId, { write: true })
        return deps.wall.decide(institutionId, actor, params.postId, body)
      },
      { params: spacePostParams, body: decisionBody },
    )
    .post(
      '/:institutionId/school/wall/posts/:postId/play',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.wall.staffPlay(
          institutionId,
          schoolActor(headers, institutionId),
          params.postId,
        )
      },
      { params: spacePostParams, body: emptyBody },
    )
}
