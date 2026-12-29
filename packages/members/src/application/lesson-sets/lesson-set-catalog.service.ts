import type { LessonSetOption } from '@sistemazero/core/lesson-sets'
import { LessonSetNotFoundError, lessonSetOption } from '../../domain/lesson-sets/lesson-set'
import type { LessonSetRepository } from '../../domain/ports/lesson-set-repository.port'
import { loadLessonSetViews } from './lesson-set-views'

/**
 * As leituras do `institutions` (lote 18, seção 2.6): a lista só com os conjuntos USÁVEIS
 * (publicados, com todas as aulas no ar e o curso publicado), por curso e nome, e um conjunto pelo
 * id para tirar o retrato. O rascunho nunca sai daqui (404, como o inexistente).
 */
export class LessonSetCatalogService {
  constructor(private readonly repo: LessonSetRepository) {}

  async usable(): Promise<LessonSetOption[]> {
    const views = await loadLessonSetViews(this.repo, await this.repo.list({ status: 'publicado' }))
    return views.filter((view) => view.usable).map(lessonSetOption)
  }

  async get(id: string): Promise<{ set: LessonSetOption; usable: boolean }> {
    const set = await this.repo.find(id)
    if (!set || set.status === 'rascunho') throw new LessonSetNotFoundError()
    const [view] = await loadLessonSetViews(this.repo, [set])
    if (!view) throw new LessonSetNotFoundError()
    return { set: lessonSetOption(view), usable: view.usable }
  }
}
