import { Elysia, t } from 'elysia'
import type { InstitutionSchoolAccessService } from '../../application/institution-school-access.service'
import type { InstitutionSchoolClassRankingService } from '../../application/institution-school-class-ranking.service'
import { SchoolNotFoundError } from '../../domain/school'
import { assertInternalCaller, schoolActor, schoolStudent } from './auth'

const uuid = t.String({ format: 'uuid' })
const classParams = t.Object({ institutionId: uuid, classId: uuid })

/**
 * Trilhas por faixa (G1b, 07/12/2026): o ranking da turma no app Escola, ao lado das outras telas
 * da turma (prefixo `/institutions/space/:institutionId/school`), pelo gateway, com o
 * `x-internal-token` e `private, no-store`. O vínculo de escola vem do cabeçalho `x-auth-institutions`
 * (o id da URL só escolhe); o convite aceito é conferido no banco a cada pedido.
 *
 * - `GET /classes/:classId/ranking`: `{enabled: false}` com o ranking desligado; ligado,
 *   `{enabled: true, className, monthKey, entries: [{position, xp, firstName, enrollmentId, name}]}`.
 *   A professora só nas turmas dela (a de outra é 404); a turma fora do ano em curso é 409; o
 *   Members fora é 503 `CLASS_RANKING_UNAVAILABLE`.
 */
export function classRankingSpaceRoutes(deps: {
  ranking: InstitutionSchoolClassRankingService
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:institutionId/school/classes/:classId/ranking',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.ranking.staffRanking(
          institutionId,
          params.classId.toLowerCase(),
          schoolActor(headers, institutionId),
        )
      },
      { params: classParams },
    )
}

/**
 * G1b: o ranking da turma no tablet, pela sessão do crachá que a borda conferiu no Auth. A escola é
 * a da claim, o perfil é o do `sub`; a turma é a da matrícula ATIVA de agora (o perfil fora da
 * matrícula é corrigido pelo Auth uma vez, como nas outras rotas do aluno).
 *
 * - `GET /institutions/school-student/class-ranking`: `{enabled: false}` com o ranking desligado
 *   (ou sem turma deste ano); ligado, `{enabled: true, className, monthKey, entries: [{position,
 *   xp, firstName, isMe}]}`, sem id de ninguém.
 */
export function classRankingStudentRoutes(deps: {
  ranking: InstitutionSchoolClassRankingService
  access: Pick<InstitutionSchoolAccessService, 'syncStudentProfile'>
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/school-student' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/class-ranking', async ({ headers }) => {
      const student = schoolStudent(headers)
      const work = () => deps.ranking.studentRanking(student.institutionId, student.profileId)
      try {
        return await work()
      } catch (error) {
        if (!(error instanceof SchoolNotFoundError)) throw error
        if (!(await deps.access.syncStudentProfile(student.institutionId, student.profileId)))
          throw error
        return work()
      }
    })
}
