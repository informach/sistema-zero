import {
  type LessonEvidenceResponse,
  parseLessonEvidenceRequest,
} from '@sistemazero/core/lesson-sets'
import type { Logger } from '@sistemazero/core/logging'
import {
  buildLessonEvidence,
  type LessonEvidenceFacts,
  lessonEvidenceCourseAllowed,
} from '../../domain/lesson-sets/lesson-evidence'
import { LessonEvidenceInvalidError, lessonOnAir } from '../../domain/lesson-sets/lesson-set'
import type { LessonEvidenceReader } from '../../domain/ports/lesson-evidence-reader.port'

const NO_FACTS: LessonEvidenceFacts = {
  completions: [],
  verifications: [],
  passes: [],
  quizzes: [],
  opened: [],
}

/**
 * `POST /members/internal/lesson-evidence` (lote 18, seção 3): os fatos de vários perfis nas aulas
 * do retrato de uma tarefa ou de um plano, até o corte. Só leitura: nada aqui escreve, e nada mexe
 * em XP, moedas, posto, conquistas, sequência, missões nem no acesso aos cursos (regra adotada 87).
 * Quem decide de quais crianças perguntar é o `institutions`, pela política de linha; o
 * `institutionId` só entra no log.
 */
export class LessonEvidenceService {
  constructor(
    private readonly reader: LessonEvidenceReader,
    private readonly clock: () => Date,
    private readonly logger: Logger,
  ) {}

  async read(input: unknown): Promise<LessonEvidenceResponse> {
    const request = parseLessonEvidenceRequest(input, this.clock())
    if (!request) throw new LessonEvidenceInvalidError()
    const lessons = await this.reader.lessons(request.lessonIds)
    if (!lessonEvidenceCourseAllowed(lessons))
      throw new LessonEvidenceInvalidError(
        'As aulas precisam ser de um mesmo curso gravado para crianças.',
      )
    // Só as aulas no ar são lidas: a indisponível volta zerada (3.4).
    const available = lessons.filter((lesson) => lessonOnAir(lesson, lesson.course))
    const facts = available.length
      ? await this.reader.facts({
          profileIds: request.profileIds,
          lessonIds: available.map((lesson) => lesson.id),
          quizBlockIds: available.flatMap((lesson) => lesson.quizBlockIds),
          until: new Date(request.until),
        })
      : NO_FACTS
    // Nunca os ids dos perfis no log (3.5).
    this.logger.info('members.lesson_evidence.read', {
      institutionId: request.institutionId,
      profiles: request.profileIds.length,
      lessons: request.lessonIds.length,
    })
    return buildLessonEvidence({ lessons, facts }, request)
  }
}
