import {
  type LessonCurriculumRefView,
  parseLessonCurriculumRefs,
} from '@sistemazero/core/learning/curriculum-refs'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import type { LessonCurriculumRefsRepository } from '../../domain/ports/lesson-curriculum-refs.port'
import { DomainError } from '../../domain/shared/errors'

/** 400 `LESSON_CURRICULUM_REFS_INVALID`: a lista fora da régua do core (a frase diz o que mudar). */
export class LessonCurriculumRefsInvalidError extends DomainError {
  readonly code = 'LESSON_CURRICULUM_REFS_INVALID'
}

/**
 * E6 (Sistema Zero Escola): as referências da BNCC de cada aula, lidas e gravadas pela equipe no
 * editor de curso do Admin. Gravar troca a lista inteira. A régua (código, texto, até 20 por aula)
 * é a do core, a mesma do formulário.
 */
export class LessonCurriculumRefsService {
  constructor(
    private readonly deps: { repository: LessonCurriculumRefsRepository; clock: () => Date },
  ) {}

  async list(lessonId: string): Promise<{ refs: LessonCurriculumRefView[] }> {
    const refs = await this.deps.repository.list(lessonId)
    if (!refs) throw new LessonNotFoundError()
    return { refs }
  }

  async replace(
    lessonId: string,
    input: unknown,
    actorId: string,
  ): Promise<{ refs: LessonCurriculumRefView[] }> {
    const parsed = parseLessonCurriculumRefs(input)
    if ('error' in parsed) throw new LessonCurriculumRefsInvalidError(parsed.error)
    const refs = await this.deps.repository.replace(
      lessonId,
      parsed.refs,
      actorId,
      this.deps.clock(),
    )
    if (!refs) throw new LessonNotFoundError()
    return { refs }
  }
}
