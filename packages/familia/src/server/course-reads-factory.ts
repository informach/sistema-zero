import type { CourseReadOptions } from '@sistemazero/member-shell/server/clients'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'

/**
 * A leitura do curso e da aula no Família (proposta Família, #32: "cursos para pais" saem do
 * Kids). O curso da vitrine adulta vem primeiro, como sempre. Só quando ele não existe ali (404)
 * e o slug está no catálogo dos cursos para pais (`learner: parents`, catálogo Kids) é que a
 * página lê o curso para pais, sem `?audience=adult`. Quem decide o acesso continua sendo o
 * Members: na sessão adulta própria ele só abre o curso para pais (o resto da vitrine Kids é
 * recusado). A conferência pelo catálogo evita que a prévia da equipe abra pelo Família um curso
 * Kids das crianças. Sem `server-only`: os testes compõem com um Members de mentira.
 */
export interface CourseReadDeps<Course, Lesson> {
  getMyCourse(slug: string, options?: CourseReadOptions): Promise<GatewayResponse<Course>>
  getLesson(
    slug: string,
    lessonId: string,
    options?: CourseReadOptions,
  ): Promise<GatewayResponse<Lesson>>
  listParentCatalog(): Promise<GatewayResponse<{ courses: readonly { courseSlug: string }[] }>>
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

export function createCourseReads<Course, Lesson>(deps: CourseReadDeps<Course, Lesson>) {
  /** Só uma leitura disponível pode comprovar a ausência de um curso para pais. */
  async function isParentCourse(slug: string): Promise<boolean> {
    const catalog = await deps.listParentCatalog().catch(() => null)
    if (catalog?.status !== 200 || !Array.isArray(catalog.body?.courses))
      throw new Error(
        'Não foi possível consultar o catálogo dos cursos para adultos. Tente novamente.',
      )
    return catalog.body.courses.some((course) => course.courseSlug === slug)
  }

  return {
    async course(slug: string): Promise<CourseRead<Course>> {
      const adult = await deps.getMyCourse(slug)
      if (adult.status !== 404 || !(await isParentCourse(slug)))
        return { result: adult, parents: false }
      return { result: await deps.getMyCourse(slug, { parents: true }), parents: true }
    },

    async lesson(slug: string, lessonId: string): Promise<LessonRead<Course, Lesson>> {
      const [course, lesson] = await Promise.all([
        deps.getMyCourse(slug),
        deps.getLesson(slug, lessonId),
      ])
      if (course.status !== 404 || !(await isParentCourse(slug)))
        return { course, lesson, parents: false }
      const [parentCourse, parentLesson] = await Promise.all([
        deps.getMyCourse(slug, { parents: true }),
        deps.getLesson(slug, lessonId, { parents: true }),
      ])
      return { course: parentCourse, lesson: parentLesson, parents: true }
    },
  }
}
