import { Elysia, t } from 'elysia'
import type { LearnerCourseService } from '../../../application/learning/learner-course.service'
import type { LearningExecutionService } from '../../../application/learning/learning-execution.service'
import type { SchoolLearningAdmissionService } from '../../../application/school-access/school-learning-admission.service'
import type { SchoolStudentLessonService } from '../../../application/school-access/school-student.service'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import type { CourseRepository } from '../../../domain/ports/course-repository.port'
import { assertInternalCaller } from '../auth'
import type { SchoolLearningRequestFactory } from '../learning-execution-request'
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
  native?: {
    request: SchoolLearningRequestFactory
    admission: Pick<SchoolLearningAdmissionService, 'prepare'>
    courses: Pick<LearnerCourseService, 'schoolDetail'>
    catalogue: Pick<CourseRepository, 'findLessonWithContent' | 'findCourseById'>
    execution: Pick<LearningExecutionService, 'open' | 'position' | 'complete'>
  }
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
    .post('/admission', ({ headers, set }) => {
      resolveSchoolStudent(headers)
      if (!deps.native) {
        set.status = 424
        return UNAVAILABLE
      }
      return deps.native.admission.prepare(deps.native.request(headers))
    })
    .get(
      '/courses/:slug',
      ({ headers, params, set }) => {
        resolveSchoolStudent(headers)
        if (!deps.native) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.native.courses.schoolDetail(deps.native.request(headers), params.slug)
      },
      { params: t.Object({ slug: t.String({ minLength: 1, maxLength: 240 }) }) },
    )
    .get(
      '/lessons/:lessonId',
      async ({ headers, params, set }) => {
        const student = resolveSchoolStudent(headers)
        if (deps.native) {
          const lesson = await deps.native.catalogue.findLessonWithContent(
            params.lessonId.toLowerCase(),
          )
          if (!lesson) throw new LessonNotFoundError()
          const course = await deps.native.catalogue.findCourseById(lesson.courseId)
          if (!course) throw new LessonNotFoundError()
          return deps.native.execution.open(
            deps.native.request(headers),
            course.slug,
            lesson.id,
            'kids',
          )
        }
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
        if (deps.native)
          return deps.native.execution.position(
            deps.native.request(headers),
            params.lessonId.toLowerCase(),
            body.seconds,
          )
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
        if (deps.native)
          return deps.native.execution.complete(
            deps.native.request(headers),
            params.lessonId.toLowerCase(),
          )
        if (!deps.lessons) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.lessons.complete(student, params.lessonId.toLowerCase())
      },
      { params: LessonParams },
    )
}
