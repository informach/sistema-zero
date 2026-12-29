import type { CourseHealthView } from '@sistemazero/core/course-health'
import { CourseNotFoundError } from '../../domain/course/course.errors'
import type { CourseHealthReader } from '../../domain/ports/course-health.port'

/** A Saúde do curso (melhoria do admin, Lote 11): a leitura da equipe, já com o piso de 10. */
export class CourseHealthService {
  constructor(
    private readonly reader: CourseHealthReader,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async read(courseId: string): Promise<CourseHealthView> {
    const view = await this.reader.read(courseId, this.clock())
    if (!view) throw new CourseNotFoundError()
    return view
  }
}
