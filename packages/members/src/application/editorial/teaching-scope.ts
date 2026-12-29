import type { EditorialItemView } from '@sistemazero/core/editorial'
import { ForbiddenError } from '@sistemazero/core/http'
import { isTeamRole } from '@sistemazero/core/identity'
import type {
  TeachingCourse,
  TeachingCoursesReader,
} from '../../domain/ports/teaching-courses.port'

/** Todos os cursos (a equipe) ou só estes (o professor). */
export type CourseScope = 'all' | ReadonlySet<string>

export function inScope(scope: CourseScope, courseId: string | null | undefined): boolean {
  return scope === 'all' || (typeof courseId === 'string' && scope.has(courseId))
}

/** O curso de um item da Publicação: o próprio curso, ou o curso da aula. */
export function itemCourse(item: Pick<EditorialItemView, 'target'>): string | null {
  if (item.target?.kind === 'course') return item.target.id
  if (item.target?.kind === 'lesson') return item.target.parentId
  return null
}

/**
 * O alcance de quem trabalha no conteúdo (melhoria do admin, Lote 16): o professor vê e trabalha
 * só nos cursos em que é autor ou revisor (`content_roles`); quem é da equipe vê todos. O papel
 * vem dos headers confiáveis do gateway.
 */
export class TeachingScope {
  constructor(private readonly courses: TeachingCoursesReader) {}

  /** Só a equipe vê todos os cursos; qualquer outro papel fica nos cursos em que trabalha. */
  async of(actor: { userId: string; role: string }): Promise<CourseScope> {
    if (isTeamRole(actor.role)) return 'all'
    return new Set((await this.courses.coursesOf(actor.userId)).map((course) => course.courseId))
  }

  /** Os cursos em que a pessoa é autora ou revisora (para a tela "Meus cursos"). */
  async mine(actor: { userId: string }): Promise<{ courses: TeachingCourse[] }> {
    return { courses: await this.courses.coursesOf(actor.userId) }
  }

  /** Recusa o curso fora do alcance (o professor não sabe nem se ele existe). */
  async assertCourse(actor: { userId: string; role: string }, courseId: string | null) {
    if (!inScope(await this.of(actor), courseId))
      throw new ForbiddenError(
        'Este curso não é seu: peça à administração para entrar como autor ou revisor.',
      )
  }
}
