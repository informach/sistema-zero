import { Elysia, t } from 'elysia'
import type { SchoolStudentLessonService } from '../../../application/school-access/school-student.service'
import { assertInternalCaller } from '../auth'
import { resolveSchoolStudent } from '../school-student'

const UNAVAILABLE = {
  error: {
    code: 'SCHOOL_ACCESS_UNAVAILABLE',
    message: 'A aula da escola não está disponível agora.',
  },
}
const LessonParams = t.Object({ lessonId: t.String({ format: 'uuid' }) })

export interface SchoolStudentRoutesDeps {
  internalToken?: string
  /** Sem o serviço montado, as rotas respondem 424. */
  lessons?: Pick<SchoolStudentLessonService, 'read' | 'savePosition' | 'complete'>
}

/**
 * E6: a aula da Jornada no tablet da escola (sessão do crachá). Só esta sessão (`resolveSchoolStudent`)
 * e só com a vaga da escola da sessão; a borda abre exatamente estas rotas para ela.
 *
 * - `GET /members/school-student/lessons/:lessonId`: a aula como o aluno a vê, com a conclusão e a
 *   posição do vídeo do perfil e `school.completionAvailable`.
 * - `PUT /members/school-student/lessons/:lessonId/position` `{seconds}`: a posição do vídeo.
 * - `POST /members/school-student/lessons/:lessonId/complete`: a conclusão (409
 *   `SCHOOL_LESSON_GATED` quando a aula pede o que só a conta guarda).
 */
export function schoolStudentRoutes(deps: SchoolStudentRoutesDeps) {
  return new Elysia({ prefix: '/members/school-student' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/lessons/:lessonId',
      async ({ headers, params, set }) => {
        const student = resolveSchoolStudent(headers)
        if (!deps.lessons) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.lessons.read(student, params.lessonId.toLowerCase())
      },
      { params: LessonParams },
    )
    .put(
      '/lessons/:lessonId/position',
      async ({ headers, params, body, set }) => {
        const student = resolveSchoolStudent(headers)
        if (!deps.lessons) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.lessons.savePosition(student, params.lessonId.toLowerCase(), body.seconds)
      },
      {
        params: LessonParams,
        body: t.Object(
          { seconds: t.Integer({ minimum: 0, maximum: 86_400 }) },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/lessons/:lessonId/complete',
      async ({ headers, params, set }) => {
        const student = resolveSchoolStudent(headers)
        if (!deps.lessons) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.lessons.complete(student, params.lessonId.toLowerCase())
      },
      { params: LessonParams },
    )
}
