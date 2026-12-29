import {
  LESSON_EVIDENCE_TIMELINE_MAX,
  type LessonEvidenceResponse,
  parseLessonEvidenceRequest,
} from '@sistemazero/core/lesson-sets'
import type { Logger } from '@sistemazero/core/logging'
import { childSkillsView } from '../../domain/learning/skill-practice'
import {
  buildLessonEvidence,
  hideFactsBeforeAssignment,
  type LessonEvidenceExtras,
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
 *
 * Lote 19 (`docs/familias-e-escolas/contratos/lote-19-area.md`, 6.2): com `timelineSince`, a linha
 * do tempo de UM perfil (a ficha do profissional); com `skillsSince`, as vezes de cada habilidade
 * nas aulas pedidas (a soma de sempre, `childSkillsView`, com o mês começando em `skillsSince`).
 * Sem os dois, o pedido e a resposta são os do lote 18.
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
    const lessonIds = available.map((lesson) => lesson.id)
    const until = new Date(request.until)
    // A régua do core só deixa os campos do lote 19 com UM perfil.
    const profileId = request.profileIds[0]
    const timelineSince = request.timelineSince
    const skillsSince = request.skillsSince
    const reads = available.length > 0
    const [facts, timeline, skillFacts] = await Promise.all([
      available.length
        ? this.reader.facts({
            profileIds: request.profileIds,
            lessonIds,
            quizBlockIds: available.flatMap((lesson) => lesson.quizBlockIds),
            until,
          })
        : NO_FACTS,
      reads && profileId !== undefined && timelineSince !== null
        ? this.reader.timeline({
            profileId,
            lessonIds,
            quizBlocks: available.flatMap((lesson) =>
              lesson.quizBlockIds.map((blockId) => ({ blockId, lessonId: lesson.id })),
            ),
            since: new Date(timelineSince),
            until,
            limit: LESSON_EVIDENCE_TIMELINE_MAX,
          })
        : undefined,
      reads && profileId !== undefined && skillsSince !== null
        ? this.reader.skillFacts({ profileId, lessonIds, since: new Date(skillsSince), until })
        : undefined,
    ])
    // E6 ("Feita antes"): para a escola, o que o aluno fez antes de receber a atividade só chega
    // quando a família deixou. Sem o `assignedSince`, nada muda (lotes 18 e 19).
    const assigned = request.assignedSince
    let visible = facts
    if (assigned && Object.keys(assigned).length > 0) {
      const sharing = await this.reader.sharingWithSchool(Object.keys(assigned))
      const hidden = new Map(
        Object.entries(assigned)
          .filter(([profileId]) => !sharing.has(profileId))
          .map(([profileId, since]) => [profileId, new Date(since)] as const),
      )
      const quizLessons = new Map(
        available.flatMap((lesson) => lesson.quizBlockIds.map((blockId) => [blockId, lesson.id])),
      )
      visible = hideFactsBeforeAssignment(facts, hidden, quizLessons)
    }
    const extras: LessonEvidenceExtras = {}
    if (timelineSince !== null) extras.timeline = timeline ?? { rows: [], cut: false }
    if (skillsSince !== null) {
      const from = new Date(skillsSince)
      extras.skills = skillFacts
        ? childSkillsView(skillFacts, { weekFrom: from, monthFrom: from }).month.map((item) => ({
            skill: item.skill,
            times: item.count,
          }))
        : []
    }
    // Nunca os ids dos perfis no log (3.5).
    this.logger.info('members.lesson_evidence.read', {
      institutionId: request.institutionId,
      profiles: request.profileIds.length,
      lessons: request.lessonIds.length,
      timeline: timelineSince !== null,
      skills: skillsSince !== null,
    })
    return buildLessonEvidence({ lessons, facts: visible, extras }, request)
  }
}
