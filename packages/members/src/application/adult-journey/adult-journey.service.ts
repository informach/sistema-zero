import {
  creatorJourneyCourseIds,
  EMPTY_ADULT_JOURNEY_POLICY,
  projectAdultJourney,
  withCreatorMasteryDefinitions,
} from '@sistemazero/core/journey'
import type { AdultJourneyRepository } from '../../domain/ports/adult-journey-repository.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import { creatorCourseContexts } from '../creator-journey/course-context'
import {
  type MasteryJourneyFactsReader,
  noMasteryJourneyFacts,
} from '../creator-journey/mastery-journey-facts'

/**
 * Lote FA (07/12/2026): o adulto é da faixa Realizador e não tem mais posto nem etapa; as
 * ferramentas vêm do `ToolAccessService`. Daqui sobram só leituras, sem gravar nada: o contexto das
 * Maestrias do adulto (`MasteryService`, sai com elas no lote seguinte) e a marcação de currículo
 * dos cursos (`courseCurriculum`), que não decide acesso mas o Família ainda lê (a ordem do
 * "próximo curso" no Início e o aviso de publicar na comemoração da aula).
 */
export class AdultJourneyService {
  constructor(
    private readonly repository: Pick<
      AdultJourneyRepository,
      'getPolicy' | 'listMilestones' | 'listGranted' | 'getReached' | 'listCourseGrants'
    >,
    private readonly courses: Pick<CourseRepository, 'findCoursesByIds'>,
    private readonly readMasteryFacts: MasteryJourneyFactsReader = noMasteryJourneyFacts,
  ) {}

  private async policy() {
    return (await this.repository.getPolicy()) ?? { version: 0, policy: EMPTY_ADULT_JOURNEY_POLICY }
  }

  /** O currículo das Maestrias do adulto e a projeção dele (só leitura). */
  async masteryContext(userId: string, extraCourseIds: readonly string[] = []) {
    const [record, milestones, frozen, reached, retainedCourseIds] = await Promise.all([
      this.policy(),
      this.repository.listMilestones(userId),
      this.repository.listGranted(userId),
      this.repository.getReached(userId),
      this.repository.listCourseGrants(userId),
    ])
    const masteryFacts = record.policy.curriculum
      ? await this.readMasteryFacts({ userId, accountId: userId, audience: 'adult' })
      : await noMasteryJourneyFacts({ userId, accountId: userId, audience: 'adult' })
    const curriculum = record.policy.curriculum
      ? withCreatorMasteryDefinitions(record.policy.curriculum, masteryFacts.masteryDefinitions)
      : null
    const catalog = curriculum
      ? await this.courses.findCoursesByIds([
          ...new Set([...creatorJourneyCourseIds(curriculum), ...extraCourseIds]),
        ])
      : []
    const projected = projectAdultJourney(
      record.policy,
      record.version,
      milestones,
      frozen,
      reached,
      { catalog, ...masteryFacts, retainedCourseIds },
    )
    return {
      policyVersion: record.version,
      curriculum,
      catalog,
      view: projected.curriculum ?? null,
      milestones,
    }
  }

  /**
   * Trilhas por faixa (T8): a marcação de currículo dos cursos do adulto e os marcos dele (só
   * leitura). A posição na Jornada não trava mais curso (T7).
   */
  async courseCurriculum(userId: string) {
    const record = await this.policy(),
      milestones = await this.repository.listMilestones(userId)
    const masteryFacts = record.policy.curriculum
      ? await this.readMasteryFacts({ userId, accountId: userId, audience: 'adult' })
      : await noMasteryJourneyFacts({ userId, accountId: userId, audience: 'adult' })
    const curriculum = record.policy.curriculum
      ? withCreatorMasteryDefinitions(record.policy.curriculum, masteryFacts.masteryDefinitions)
      : undefined
    return {
      curriculum,
      courseContexts: creatorCourseContexts(curriculum),
      milestones: new Map(
        milestones.map((fact) => [
          fact.courseId,
          { completed: fact.completed, showcased: fact.showcased },
        ]),
      ),
    }
  }
}
