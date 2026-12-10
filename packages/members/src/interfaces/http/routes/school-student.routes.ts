import { Elysia, t } from 'elysia'
import type { SchoolStudentActivityService } from '../../../application/school-access/school-student-activity.service'
import { assertInternalCaller } from '../auth'
import { resolveSchoolStudent } from '../school-student'

const UNAVAILABLE = {
  error: {
    code: 'SCHOOL_ACCESS_UNAVAILABLE',
    message: 'A atividade da escola não está disponível agora.',
  },
}
const ActivityParams = t.Object({ activityId: t.String({ format: 'uuid' }) })

export interface SchoolStudentRoutesDeps {
  internalToken?: string
  /** Lote K: a tentativa da escola na atividade da biblioteca. Sem o serviço, 424. */
  activities?: Pick<SchoolStudentActivityService, 'start'>
}

/**
 * Lote K: `POST /members/school-student/activities/:activityId/attempt` (o `activityId` é a atividade
 * da escola): a tentativa da escola na atividade da biblioteca, sem conta nem família, depois de o
 * serviço das escolas confirmar quem recebeu. Repetir devolve a aberta (200). Só a sessão do crachá
 * (`resolveSchoolStudent`).
 *
 * C2: as três rotas da aula do E6 (ler, posição e concluir) saíram. A aula do tablet usa o player
 * comum pelos caminhos nativos, com o despachante do crachá (`nativeLearningExecutionRequest`), os
 * mesmos gravadores e critérios da família e a admissão explícita antes da primeira escrita.
 */
export function schoolStudentRoutes(deps: SchoolStudentRoutesDeps) {
  return new Elysia({ prefix: '/members/school-student' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/activities/:activityId/attempt',
      async ({ headers, params, set }) => {
        const student = resolveSchoolStudent(headers)
        if (!deps.activities) {
          set.status = 424
          return UNAVAILABLE
        }
        const attempt = await deps.activities.start(student, params.activityId.toLowerCase())
        set.status = attempt.created ? 201 : 200
        return { attempt }
      },
      { params: ActivityParams },
    )
}
