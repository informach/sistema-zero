import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'

/** O Members já validou o aplicativo e a identidade. Nunca deduzir acesso de um 404. */
export interface CourseReadDeps<Course, Lesson> {
  getMyCourse(slug: string): Promise<GatewayResponse<Course>>
  getLesson(slug: string, lessonId: string): Promise<GatewayResponse<Lesson>>
}

export interface CourseRead<Course> {
  result: GatewayResponse<Course>
  /** `true` quando o curso aberto é um curso para pais (rótulo e volta próprios na tela). */
  parents: boolean
}

export interface LessonRead<Course, Lesson> {
  course: GatewayResponse<Course>
  lesson: GatewayResponse<Lesson>
  parents: boolean
}

export function createCourseReads<Course extends { forParents?: true }, Lesson>(
  deps: CourseReadDeps<Course, Lesson>,
) {
  const belongsToParent = (reply: GatewayResponse<Course>) =>
    reply.status === 200 && reply.body?.forParents === true
  return {
    async course(slug: string): Promise<CourseRead<Course>> {
      const result = await deps.getMyCourse(slug)
      return { result, parents: belongsToParent(result) }
    },
    async lesson(slug: string, lessonId: string): Promise<LessonRead<Course, Lesson>> {
      const [course, lesson] = await Promise.all([
        deps.getMyCourse(slug),
        deps.getLesson(slug, lessonId),
      ])
      return { course, lesson, parents: belongsToParent(course) }
    },
  }
}
